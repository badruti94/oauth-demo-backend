const express = require('express');
const axios   = require('axios');
const jwt     = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const pool   = require('../db/pool');
const router = express.Router();
const client = new OAuth2Client(process.env.CLIENT_ID);

// POST /auth/google/callback
// Body: { code: string }
// FE kirim authorization_code yang didapat dari Google redirect
router.post('/google/callback', async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'Missing authorization code' });
  }

  try {
    // --- 1. Tukar code dengan token ke Google ---
    const tokenResponse = await axios.post(
      'https://oauth2.googleapis.com/token',
      {
        code,
        client_id:     process.env.CLIENT_ID,
        client_secret: process.env.CLIENT_SECRET,
        redirect_uri:  'http://localhost:5678/rest/oauth2-credential/callback', // harus sama persis dengan di Google Console & FE
        grant_type:    'authorization_code',
      },
      { headers: { 'Content-Type': 'application/json' } }
    );

    const { id_token } = tokenResponse.data;

    if (!id_token) {
      return res.status(502).json({ error: 'No id_token received from Google' });
    }

    // --- 2. Verify dan decode id_token via Google public keys ---
    const ticket = await client.verifyIdToken({
      idToken:  id_token,
      audience: process.env.CLIENT_ID,
    });

    const payload = ticket.getPayload();
    // payload berisi: sub, email, name, picture, email_verified, dll

    if (!payload.email_verified) {
      return res.status(403).json({ error: 'Google email not verified' });
    }

    const { sub, email, name, picture } = payload;

    // --- 3. Upsert user ke DB ---
    const result = await pool.query(
      `INSERT INTO users (email, name, avatar_url, provider, provider_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (provider, provider_id)
       DO UPDATE SET
         email      = EXCLUDED.email,
         name       = EXCLUDED.name,
         avatar_url = EXCLUDED.avatar_url,
         updated_at = NOW()
       RETURNING id, email, name, avatar_url`,
      [email, name, picture, 'google', sub]
    );

    const user = result.rows[0];

    // --- 4. Generate JWT internal ---
    const internalToken = jwt.sign(
      {
        sub:        user.id,
        email:      user.email,
        name:       user.name,
        avatar_url: user.avatar_url,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      token: internalToken,
      user: {
        id:         user.id,
        email:      user.email,
        name:       user.name,
        avatar_url: user.avatar_url,
      },
    });

  } catch (err) {
    console.error('OAuth callback error:', err.response?.data || err.message);

    // Error dari Google token exchange
    if (err.response?.data?.error) {
      return res.status(502).json({
        error:   'Google token exchange failed',
        details: err.response.data.error_description || err.response.data.error,
      });
    }

    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
