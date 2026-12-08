-- Migration 0028: token reset sandi ("lupa sandi"), satu token aktif per user.
-- Token mentah tidak pernah disimpan: token_hash = hex(SHA-256(token)). Waktu dalam milidetik epoch.
-- Meminta tautan baru menimpa token lama; token dihapus begitu dipakai.

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_ms INTEGER NOT NULL,
    last_sent_ms INTEGER NOT NULL,
    window_start_ms INTEGER NOT NULL,
    sent_in_window INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_tokens_hash ON password_reset_tokens(token_hash);
