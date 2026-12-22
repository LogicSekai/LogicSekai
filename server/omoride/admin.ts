/**
 * Logika murni panel admin OmoRide (/admin/omoride). Tanpa auto-import Nitro agar bisa diuji unit.
 */
import { effectivePlan, type EntitlementRow, type OmoPlan } from './plans'

export type EntSource = 'admin' | 'web' | 'play' | 'lainnya'

export interface EntitlementSummaryRow extends EntitlementRow {
    source: string
}

export interface EntitlementSummary {
    /** Pelanggan yang paketnya berlaku sekarang (Plus/Klub). */
    active: number
    byPlan: Record<Exclude<OmoPlan, 'free'>, number>
    bySource: Record<EntSource, number>
    /** Baris hak yang tidak berlaku lagi (kedaluwarsa, dicabut, hold). */
    inactive: number
}

export function normalizeSource(s: string | null | undefined): EntSource {
    return s === 'admin' || s === 'web' || s === 'play' ? s : 'lainnya'
}

/** Hitung pelanggan aktif per paket & per sumber dari baris omoride_entitlements. */
export function summarizeEntitlements(rows: readonly EntitlementSummaryRow[], nowMs: number): EntitlementSummary {
    const out: EntitlementSummary = {
        active: 0,
        byPlan: { plus: 0, klub: 0 },
        bySource: { admin: 0, web: 0, play: 0, lainnya: 0 },
        inactive: 0,
    }
    for (const r of rows) {
        const plan = effectivePlan(r, nowMs)
        if (plan === 'free') {
            out.inactive++
            continue
        }
        out.active++
        out.byPlan[plan]++
        out.bySource[normalizeSource(r.source)]++
    }
    return out
}

/** Halaman yang benar-benar ada: 1..jumlah halaman (yang diminta terlalu jauh jatuh ke halaman terakhir). */
export function pageOf(raw: unknown, total: number, size: number): { page: number; pages: number; offset: number } {
    const pages = Math.max(1, Math.ceil(total / size))
    const n = Math.floor(Number(raw))
    const page = Math.min(pages, Math.max(1, Number.isFinite(n) ? n : 1))
    return { page, pages, offset: (page - 1) * size }
}

/** Potong purchaseToken Google Play agar tidak tampil utuh di panel (rahasia pembelian). */
export function maskToken(token: string | null | undefined, keep = 6): string {
    if (!token) return ''
    if (token.length <= keep * 2) return `${token.slice(0, 2)}…`
    return `${token.slice(0, keep)}…${token.slice(-keep)}`
}

/**
 * Pencarian dari kueri admin: buang '@' di depan, spasi & karakter kontrol, batasi panjang.
 * '_' dipertahankan (username memakainya); sebagai wildcard LIKE ia hanya memperluas hasil.
 */
export function cleanSearch(raw: unknown): string {
    return String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/^@/, '').slice(0, 60)
}

/** Halaman & ukuran halaman dari query (ukuran 1–100, default 50). */
export function parsePaging(q: { page?: unknown; pageSize?: unknown }, defSize = 50) {
    const page = Math.max(1, Math.floor(Number(q.page) || 1))
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(q.pageSize) || defSize)))
    return { page, pageSize, offset: (page - 1) * pageSize }
}

/** Status sakelar env (string runtimeConfig) untuk ditampilkan; sama dengan plansEnforced(). */
export function flagOn(raw: unknown): boolean {
    return raw === true || raw === 1 || raw === '1' || raw === 'true'
}

export interface CloudAgg {
    userId: string
    n: number | string | null
    bytes: number | string | null
    lastMs: number | string | null
}

export interface CloudUsage {
    userId: string
    trips: number
    moments: number
    bytes: number
    lastMs: number | null
}

/** Gabungkan agregat per akun dari omoride_trips & omoride_trip_moments; urut byte terbanyak. */
export function mergeCloudUsage(trips: readonly CloudAgg[], moments: readonly CloudAgg[]): CloudUsage[] {
    const by = new Map<string, CloudUsage>()
    const get = (id: string) => {
        let u = by.get(id)
        if (!u) { u = { userId: id, trips: 0, moments: 0, bytes: 0, lastMs: null }; by.set(id, u) }
        return u
    }
    const last = (a: number | null, b: unknown) => {
        const v = b == null ? null : Number(b)
        if (v == null || !Number.isFinite(v)) return a
        return a == null ? v : Math.max(a, v)
    }
    for (const t of trips) {
        const u = get(t.userId)
        u.trips += Number(t.n ?? 0)
        u.bytes += Number(t.bytes ?? 0)
        u.lastMs = last(u.lastMs, t.lastMs)
    }
    for (const m of moments) {
        const u = get(m.userId)
        u.moments += Number(m.n ?? 0)
        u.bytes += Number(m.bytes ?? 0)
        u.lastMs = last(u.lastMs, m.lastMs)
    }
    return [...by.values()].sort((a, b) => b.bytes - a.bytes || a.userId.localeCompare(b.userId))
}

/** Status tampilan satu baris hak: 'aktif', 'tenggang', 'kedaluwarsa', 'dicabut', 'hold'. */
export function entitlementState(r: EntitlementRow, nowMs: number): 'aktif' | 'tenggang' | 'kedaluwarsa' | 'dicabut' | 'hold' {
    if (r.status === 'revoked') return 'dicabut'
    if (r.status === 'hold') return 'hold'
    if (effectivePlan(r, nowMs) === 'free') return 'kedaluwarsa'
    if (r.expiresMs != null && nowMs >= r.expiresMs) return 'tenggang'
    return r.status === 'grace' ? 'tenggang' : 'aktif'
}
