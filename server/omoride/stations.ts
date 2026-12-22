/**
 * Logika murni POI tempat isi daya (SPKLU) OmoRide. Tanpa auto-import Nitro agar bisa diuji unit.
 *
 * Alur: pengguna menandai di lokasi (`pending`) → admin menyetujui (`approved`, dikirim ke semua HP)
 * atau menolak (`rejected`). Dihapus = `removed`, agar HP yang sudah menyimpannya ikut menghapus.
 */
/** Colokan AC, DC, lalu lainnya. Kunci sama dengan StationSocket di OmoRide; jangan diubah, hanya ditambah. */
export const STATION_SOCKETS = [
    'plug', 'cee', 'type1', 'type2', 'gbt_ac', 'nacs_ac',
    'ccs1', 'ccs2', 'chademo', 'gbt_dc', 'nacs_dc', 'chaoji', 'type6',
    'swap', 'other',
] as const
export const STATION_STATUSES = ['pending', 'approved', 'rejected', 'removed'] as const
export type StationStatus = (typeof STATION_STATUSES)[number]

/** Baris per halaman sinkron, kiriman per akun per hari, dan jarak yang dianggap tempat yang sama. */
export const STATION_PAGE = 1000
export const STATION_DAILY_MAX = 30
export const STATION_SAME_M = 30

export interface StationFields {
    name: string
    lat: number
    lng: number
    sockets: string
    fee: '' | 'free' | 'paid'
    hours: string
    note: string
    motorcycle: boolean
}

const text = (v: unknown, max: number) =>
    (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

/** "24/7" atau "HH:MM-HH:MM"; kosong bila tidak diketahui; null bila bentuknya salah. */
export function parseHours(v: unknown): string | null {
    const s = text(v, 20)
    if (!s || s === '24/7') return s
    const m = /^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec(s)
    if (!m) return null
    const [a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number]
    const from = a * 60 + b
    const to = c * 60 + d
    return b < 60 && d < 60 && to <= 24 * 60 && from < to ? s : null
}

/** Periksa & rapikan isian. Mengembalikan pesan kesalahan (string) bila tidak sah. */
export function parseStation(body: any): StationFields | string {
    const name = text(body?.name, 80)
    if (name.length < 3) return 'Nama tempat minimal 3 huruf'
    const { lat, lng } = body ?? {}
    if (typeof lat !== 'number' || typeof lng !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) {
        return 'Lokasi tidak sah'
    }
    const hours = parseHours(body.hours)
    if (hours === null) return 'Jam buka harus "24/7" atau seperti 08:00-22:00'
    const given = Array.isArray(body.sockets) ? body.sockets : []
    return {
        name,
        lat: Math.round(lat * 1e6) / 1e6,
        lng: Math.round(lng * 1e6) / 1e6,
        sockets: STATION_SOCKETS.filter((s) => given.includes(s)).join(','),
        fee: body.fee === 'free' || body.fee === 'paid' ? body.fee : '',
        hours,
        note: text(body.note, 200),
        motorcycle: body.motorcycle !== false,
    }
}

/** Bentuk untuk aplikasi. Identitas penanda tidak dibuka. */
export function stationDto(r: any) {
    return {
        id: r.id as string,
        name: r.name as string,
        lat: r.lat as number,
        lng: r.lng as number,
        sockets: String(r.sockets ?? '').split(',').filter(Boolean),
        fee: (r.fee ?? '') as string,
        hours: (r.hours ?? '') as string,
        note: (r.note ?? '') as string,
        motorcycle: !!r.motorcycle,
    }
}

export interface StationCursor { since: number; after: string }

/** Penanda sinkron dari query; since = 0 berarti ambil semuanya. */
export function parseCursor(q: { since?: unknown; after?: unknown }): StationCursor {
    const since = Math.floor(Number(q.since))
    return {
        since: Number.isFinite(since) && since > 0 ? since : 0,
        after: /^[A-Za-z0-9_-]{1,64}$/.test(String(q.after ?? '')) ? String(q.after) : '',
    }
}

/** Satu halaman sinkron dari baris terurut (updated_ms, id): yang disetujui & id yang harus dihapus. */
export function stationPage(rows: readonly any[], cursor: StationCursor, limit = STATION_PAGE) {
    const last = rows[rows.length - 1]
    return {
        stations: rows.filter((r) => r.status === 'approved').map(stationDto),
        removed: rows.filter((r) => r.status !== 'approved').map((r) => r.id as string),
        cursor: last ? { since: last.updatedMs as number, after: last.id as string } : cursor,
        more: rows.length >= limit,
    }
}
