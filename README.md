# OAuth 2.0 Demo — Backend (Google)

Demo alur **OAuth 2.0 / OpenID Connect** dengan Google di sisi backend: menukar
authorization code menjadi token, memverifikasi identitas, menyimpan user ke PostgreSQL, lalu
menerbitkan JWT untuk aplikasi.

**Express + PostgreSQL + google-auth-library + jsonwebtoken**

## Alur

```text
FE  -> redirect ke accounts.google.com (SCOPE: openid profile email)
FE  <- Google mengembalikan authorization code di callback
FE  -> POST /auth/google/callback { code }
BE  -> tukar code ke Google (client_id + client_secret + redirect_uri)
BE  -> verifikasi ID token, upsert user ke tabel users
BE  <- { token: JWT }
FE  -> GET /api/me dengan header Authorization: Bearer <JWT>
```

## Endpoint

| Method | Path | Keterangan |
|---|---|---|
| POST | `/auth/google/callback` | tukar authorization code, balikan JWT |
| GET | `/api/me` | data user dari JWT (butuh `Authorization: Bearer ...`) |
| GET | `/health` | health check |

## Menjalankan

```bash
npm install
# buat .env berisi variabel di bawah
psql -f migration/001_create_users.sql
npm run dev
```

## Environment

| Variabel | Keterangan |
|---|---|
| `PORT` | port backend (default 3000) |
| `CLIENT_ID`, `CLIENT_SECRET` | kredensial OAuth dari Google Cloud Console |
| `JWT_SECRET` | kunci tanda tangan JWT |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | koneksi PostgreSQL |

`redirect_uri` harus sama persis di Google Console, frontend, dan backend.

> Demo pembelajaran, bukan sistem produksi.