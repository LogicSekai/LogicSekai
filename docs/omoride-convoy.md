# OmoRide — Konvoi Live & Laporan Jalan (backend Logic Sekai)

## Arsitektur

```
Android OmoRide ──Bearer──┐                         ┌── D1 logic-sekai-db (omoride_* tabel)
Dasbor web (/omo/konvoi) ─cookie─► Pages "logicsekai" ┤
                                   (Nitro _worker.js) └── binding CONVOY_ROOM ─► Worker "logicsekai-convoy"
                                                                                  └ Durable Object ConvoyRoom
                                                                                    (1 instance / konvoi, WS Hibernation)
```

- **Kenapa Worker pendamping?** Pages (mode advanced `_worker.js`) tidak bisa mendefinisikan kelas
  Durable Object. Kelas `ConvoyRoom` ada di `workers/omoride-convoy/` (repo yang sama) dan di-bind
  Pages lewat `script_name` di `wrangler.toml`.
- **Upgrade WebSocket** dicegat di entry Worker kustom `server/omoride/entry.cloudflare-pages.ts`
  (salinan entry bawaan Nitro + `ws-gate.ts`), karena respons 101 tidak bisa lewat h3/localFetch.
  Gerbang memverifikasi sesi + keanggotaan lalu meneruskan identitas tepercaya (header `X-Omo-*`) ke DO.
- **Auth** = sesi Logic Sekai yang sama (`user_sessions`). Browser: cookie `ls_session`.
  Android: `POST /api/omoride/auth/login` → token → header `Authorization: Bearer <token>`
  (berlaku 7 hari, diperpanjang otomatis; logout/ganti password/suspend mencabutnya).
- **Privasi:** posisi hanya di attachment WebSocket DO (tidak pernah ke D1), hanya ke anggota room,
  hanya selama koneksi terbuka. Keluar → socket ditutup (4001). Akhiri → semua state room dihapus (4000).
  Mode hantu menyembunyikan posisi dari semua anggota.

## Deploy (urutan penting)

```bash
bun run db:push:prod          # terapkan migrasi 0021_omoride_convoy ke D1 remote
bun run convoy:deploy         # deploy Worker pendamping + migrasi DO (v1, SQLite-backed)
bun run deploy:build          # build & deploy Pages (sekarang mem-bind CONVOY_ROOM)
```

Dev lokal penuh (dengan realtime): `bun run convoy:dev` di satu terminal, lalu
`bun run build:production && npx wrangler pages dev dist` di terminal lain. `bun run dev` (Nuxt) tetap
jalan untuk REST & UI, tapi tanpa Durable Object (WS → 426, `/live` → 503).

## REST — `/api/omoride/*` (JSON, auth wajib kecuali disebut)

| Metode & path | Body / query | Keterangan |
|---|---|---|
| `POST auth/login` | `{email,password}` | → `{token, expiresAt, user}` (rate-limit ketat) |
| `POST auth/logout` | — | cabut token Bearer |
| `GET me` / `PATCH me` | `{displayName?, ghostDefault?}` | profil OmoRide, konvoi aktif, jumlah undangan |
| `POST convoys` | `{name, destination?:{lat,lng,name}}` | → konvoi (`code`, `joinUrl`, `wsPath`); maks 3 aktif per leader |
| `GET convoys[?all=1]` | — | konvoi saya |
| `POST convoys/join` | `{code}` | kode 6 karakter (rate-limit ketat); maks 30 anggota |
| `GET convoys/:id` | — | detail + anggota (khusus anggota) |
| `POST convoys/:id/invite` | `{username}` | undang akun Logic Sekai |
| `POST convoys/:id/destination` | `{lat,lng,name}` / `{clear:true}` | khusus leader |
| `GET convoys/:id/live` | — | snapshot room (fallback polling) |
| `POST convoys/:id/leave` | — | anggota keluar (leader tidak bisa) |
| `GET me` → `subscription` | — | paket langganan: `plan` (free/plus/klub), `enforced`, `limits` (convoyMembers, convoysLed, momentsPerTrip, slideshowPhotos, videoMaxHeight, videoPro, reportsFull, extraThemes, cloudSync, convoyVoice, tourStops, energyStats), `source`, `expiresMs`, `status`, `autoRenew`. Batas konvoi ditegakkan server dari paket leader. Sakelar env `NUXT_OMORIDE_PLANS_ENFORCED` |
| `POST billing/play/verify` | Bearer | build Play: `{ purchaseToken, productId }` → verifikasi `subscriptionsv2`, tautkan token ke akun (409 bila milik akun lain), acknowledge, hak `source=play`. Balasan `{ status, subscription }`. Secret `GOOGLE_PLAY_SERVICE_ACCOUNT` |
| `POST billing/play/rtdn?token=` | token URL | RTDN Google Play (Pub/Sub push): perpanjang, tenggang, hold, batal, kedaluwarsa, refund. Secret `OMORIDE_RTDN_TOKEN` |
| `POST billing/web/checkout` · `notification` · `verify` · `GET billing/web/history` | `{plan, period}` · webhook Midtrans · `{orderId}` | langganan web (Midtrans Snap, order_id `OMO-…`, D1 `omoride_payments` migrasi 0024). Halaman `/omo/plus`. Sakelar `NUXT_OMORIDE_PAYMENTS_OPEN` (sebelumnya hanya superadmin) |
| `GET/POST /api/admin/omoride/entitlements` | `{username, plan, days?, note?}` | admin: daftar / beri / cabut paket manual (D1 `omoride_entitlements`, migrasi 0023) |
| `POST account/delete` | `{password, scope:'omoride'\|'all'}` | hapus data OmoRide (konvoi diakhiri/ditinggalkan, undangan, profil, laporan, cadangan cloud) atau seluruh akun (soft delete + anonimkan + cabut sesi); akun kreator/admin ditolak untuk `all`. Web: `/omo/hapus-akun`, privasi: artikel `/artikel/kebijakan-privasi-omoride` (`/omo/privasi` dialihkan 301) |
| `GET sync/state` | — | cadangan cloud: `{canUpload, usedBytes, quotaBytes, trips[], moments[]}` termasuk penanda `deleted` (D1 `omoride_trips`, `omoride_trip_moments`, migrasi 0025) |
| `GET sync/state` → `retention` | — | `{lapsedMs, purgeAtMs}` bila langganan berakhir: data cloud dihapus permanen 90 hari setelah `lapsedMs` oleh cron harian Worker `logicsekai-convoy` (D1 `omoride_cloud_retention`, migrasi 0026). Berlangganan lagi → dibatalkan |
| `PUT sync/trips/:startMs` · `GET` · `DELETE` | `{endMs, distanceM, movingMs, maxSpeed, energyKwh, costRp, category, note, startPlace, endPlace, version, points, pointsCount}` | perjalanan diidentifikasi `startMs`; `points` = teks delta `dt,dlat·1e6,dlng·1e6,spd·10;` disimpan ter-gzip di R2 `private/omoride/<userId>/trips/`. PUT butuh `limits.cloudSync` (402), kuota 5 GB (413). DELETE menyisakan penanda hapus & menghapus foto perjalanan itu |
| `PUT sync/moments/:id?trip&taken&lat&lng` · `GET` · `DELETE` | JPEG mentah ≤ 8 MB | `:id` = SHA-256 isi (diverifikasi); perjalanan harus sudah ada (409). Berkas di R2 `private/omoride/<userId>/moments/` — prefix `private/` diblokir dari `/api/files` |
| `POST convoys/:id/leader` | `{userId}` | khusus leader; serahkan peran leader (D1 lalu room → pesan `leader`) |
| `POST convoys/:id/kick` | `{userId}` | khusus leader; `role='removed'`, socket ditutup 4002. Masuk lagi hanya lewat undangan leader (kode/tautan ditolak 403) |
| `POST convoys/:id/end` | — | khusus leader |
| `GET invites` / `POST invites/:id` | `{accept}` | undangan tertunda |
| `POST reports` | `{type,lat,lng,note?}` | laporan komunitas publik (maks 20/jam/user) |
| `GET reports?lat&lng&radius` | radius m (100–50000, default 5000) | **publik**, terdekat dulu, maks 200 |
| `POST reports/:id/vote` | `{vote:'confirm'\|'clear'}` | 1 suara/user; hilang bila clears≥3 & clears>confirms |
| `GET stations?since&after` | penanda dari `cursor` sebelumnya | **publik**, POI tempat isi daya (SPKLU) yang disetujui: `{stations[], removed[], cursor, more}`. Tanpa `since` = seluruh daftar; HP menyimpannya offline (migrasi 0029) |
| `GET stations/mine` | — | tempat yang ditandai akun ini + `status` (pending/approved/rejected) |
| `POST stations` | `{id,name,lat,lng,sockets[],fee,hours,note,motorcycle,accuracyM?}` | `id` dari HP (idempoten); menunggu persetujuan di `/admin/omoride/spklu`. Maks 30/hari; 409 bila sudah ada dalam 30 m |
| `DELETE stations/:id` | — | hapus milik sendiri (status `removed`, ikut hilang dari HP lain) |

Tautan undangan: `https://logicsekai.com/omo/konvoi/gabung?kode=XXXXXX` (halaman menawarkan deep link
`omoride://konvoi/gabung?kode=XXXXXX` di Android).

## WebSocket — `wss://logicsekai.com/api/omoride/convoys/:id/ws`

Header `Authorization: Bearer <token>` (Android) atau cookie + Origin same-site (web).
Query opsional: `client=app|web`, `ghost=1|0` (default dari profil).
Heartbeat: kirim teks persis `{"t":"ping"}` tiap ~25 dtk → balasan `{"t":"pong"}` (tanpa membangunkan DO).

**Klien → server**

| `t` | field | catatan |
|---|---|---|
| `pos` | `lat,lng,spd,bearing,batt` | `spd` **m/s** (Location.speed), `batt` 0–100 atau -1; min. interval 0,9 dtk; diabaikan saat hantu |
| `ghost` | `on` | berlaku untuk semua koneksi user itu |
| `report` | `type,lat,lng,note?,public?` | `public` default true (ikut tampil di laporan komunitas); maks 10/10 mnt |
| `confirm` / `clear` | `id` | 1 suara per user (bisa diganti) |
| `dest` | `lat,lng,name` / `clear:true` | khusus leader |
| `shout` | `kind` | pesan cepat tanpa teks bebas: leader `regroup/pray/charge/rest/rain/slow/go`, anggota `wait`; 1 per 8 dtk |
| `rally` | `lat,lng,name` / `clear:true` | khusus leader; titik kumpul, berlaku 3 jam |

**Server → klien**

| `t` | isi |
|---|---|
| `welcome` | `you, meta{convoyId,leaderId,name}, members[{userId,role,profile,ghost,clients,pos}], reports[], destination, arrived[userId]` |
| `member_join` | `userId, role, profile, ghost, client` |
| `member_left` | `userId, removed?` |
| `arrived` | `userId` — anggota dalam 60 m dari tujuan |
| `shout` | `kind, from, name, leader, ts, lat?, lng?` |
| `rally` | `rally` (`lat,lng,name,setAt`) atau null |
| `leader` | `leaderId` — peran leader berpindah |
| `removed` | — dikirim ke anggota yang dikeluarkan sebelum socket ditutup 4002 |
| `pos` | `userId, lat,lng,spd,bearing,batt,ts` |
| `ghost` | `userId, on` |
| `report` | `report{id,type,lat,lng,note,isPublic,createdMs,expiresMs,confirms,clears,mine,myVote}` |
| `report_update` | `id, confirms, clears, expiresMs` |
| `report_expire` | `id` |
| `dest` | `destination` (atau null), `arrived[]`, `reason?` (`all_arrived`) — tujuan dengan koordinat sama diabaikan (status tiba tidak direset). Tujuan dihapus otomatis bila semua anggota online non-hantu sudah sampai |
| `ended` | konvoi diakhiri |
| `error` | `code, message` |

Kode tutup: `4000` konvoi diakhiri, `4001` keluar, `4002` dikeluarkan leader. Upgrade ditolak: 401 (sesi), 403 (bukan
anggota / Origin asing), 410 (konvoi selesai), 503 (binding belum ada).

TTL laporan: jam 30 mnt · police 60 mnt · pothole 7 hari · flood 3 jam · crash 60 mnt · hazard 2 jam
(`confirm` memperpanjang). Konstanta ada di `server/utils/omoride.ts` dan `workers/omoride-convoy/src/convoy-room.ts` — ubah keduanya bersamaan.
