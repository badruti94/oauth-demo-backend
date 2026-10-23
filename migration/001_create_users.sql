CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  name          VARCHAR(255),
  avatar_url    VARCHAR(500),
  password_hash VARCHAR(255),
  provider      VARCHAR(50),
  provider_id   VARCHAR(255),
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_provider
  ON users (provider, provider_id);

CREATE INDEX IF NOT EXISTS idx_users_email
  ON users (email);
