-- Migration 0029: POI tempat isi daya (SPKLU) milik OmoRide, ditandai pengguna di lokasi.
-- Hanya baris 'approved' yang dikirim ke semua pengguna. Penghapusan = status 'removed' agar HP yang
-- sudah menyimpannya ikut menghapus (sinkron berdasarkan updated_ms). Akun dihapus → user_id null.
-- Waktu dalam milidetik epoch.

CREATE TABLE IF NOT EXISTS omoride_stations (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    -- Jenis colokan dipisah koma: plug,type2,ccs2,chademo,swap,other
    sockets TEXT NOT NULL DEFAULT '',
    fee TEXT NOT NULL DEFAULT '',
    hours TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    motorcycle INTEGER NOT NULL DEFAULT 1,
    accuracy_m REAL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_ms INTEGER NOT NULL,
    updated_ms INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_omoride_stations_updated ON omoride_stations(updated_ms, id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_omoride_stations_geo ON omoride_stations(lat, lng);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_omoride_stations_user ON omoride_stations(user_id, created_ms);
