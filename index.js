require('dotenv').config();

const express        = require('express');
const cors           = require('cors');
const authRouter     = require('./routes/auth');
const authMiddleware = require('./middleware/authMiddleware');

const app  = express();
const PORT = process.env.PORT || 3000;

// --- Middleware global ---
app.use(cors({
  origin: 'http://localhost:5678',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// --- Routes ---
app.use('/auth', authRouter);

// GET /api/me — protected
app.get('/api/me', authMiddleware, (req, res) => {
  // req.user sudah diisi oleh authMiddleware dari JWT payload
  res.json({
    id:         req.user.sub,
    email:      req.user.email,
    name:       req.user.name,
    avatar_url: req.user.avatar_url,
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
