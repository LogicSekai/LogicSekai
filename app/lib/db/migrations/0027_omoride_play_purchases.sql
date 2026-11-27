-- Migration 0027: langganan OmoRide lewat Google Play Billing (build Play).
-- Satu baris per purchaseToken. Dipakai untuk menautkan notifikasi RTDN (Pub/Sub) ke akun, dan
-- mencegah satu token dipakai dua akun. Status & masa berlaku hak tetap di omoride_entitlements
-- (source = 'play', external_ref = purchase_token). Waktu dalam milidetik epoch.

CREATE TABLE IF NOT EXISTS omoride_play_purchases (
    purchase_token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    -- Token lama yang digantikan (upgrade/downgrade/berlangganan ulang); null bila pembelian baru.
    linked_token TEXT,
    -- subscriptionState Google (SUBSCRIPTION_STATE_ACTIVE, ..._CANCELED, ..._EXPIRED, ...).
    state TEXT NOT NULL,
    expires_ms INTEGER,
    acknowledged INTEGER NOT NULL DEFAULT 0,
    created_ms INTEGER NOT NULL,
    updated_ms INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_omoride_play_purchases_user ON omoride_play_purchases(user_id);
