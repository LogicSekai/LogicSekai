/** Format & label bersama halaman admin OmoRide (/admin/omoride/*). */

export function omoFmtDate(ms: number | null | undefined, withTime = true): string {
    if (ms == null) return '—'
    return new Date(ms).toLocaleString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    })
}

export function omoFmtBytes(n: number | null | undefined): string {
    const v = Number(n ?? 0)
    if (v < 1024) return `${v} B`
    if (v < 1024 ** 2) return `${(v / 1024).toFixed(1)} KB`
    if (v < 1024 ** 3) return `${(v / 1024 ** 2).toFixed(1)} MB`
    return `${(v / 1024 ** 3).toFixed(2)} GB`
}

export function omoFmtIDR(n: number | null | undefined): string {
    return `Rp ${Number(n ?? 0).toLocaleString('id-ID')}`
}

/** Sisa waktu relatif singkat, mis. "12 hari lagi" / "3 jam lalu". */
export function omoRelative(ms: number | null | undefined, now = Date.now()): string {
    if (ms == null) return 'tanpa batas'
    const d = ms - now
    const abs = Math.abs(d)
    const unit = abs >= 86_400_000 ? `${Math.round(abs / 86_400_000)} hari`
        : abs >= 3_600_000 ? `${Math.round(abs / 3_600_000)} jam`
            : `${Math.max(1, Math.round(abs / 60_000))} menit`
    return d >= 0 ? `${unit} lagi` : `${unit} lalu`
}

export const OMO_PLAN_LABEL: Record<string, string> = { free: 'Gratis', plus: 'Plus', klub: 'Klub' }
export const OMO_SOURCE_LABEL: Record<string, string> = { admin: 'Admin', web: 'Web (Midtrans)', play: 'Google Play', lainnya: 'Lainnya' }
export const OMO_REPORT_LABEL: Record<string, string> = {
    jam: 'Macet', police: 'Polisi', pothole: 'Jalan rusak', flood: 'Banjir', crash: 'Kecelakaan', hazard: 'Bahaya',
}

export function omoPlanCls(plan: string): string {
    switch (plan) {
        case 'klub': return 'bg-amber-500/10 text-amber-500 border-amber-500/30'
        case 'plus': return 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30'
        default: return 'bg-gray-500/10 text-gray-400 border-gray-500/30'
    }
}

export function omoStateCls(state: string): string {
    switch (state) {
        case 'aktif': case 'active': case 'paid': case 'settlement': case 'success':
            return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
        case 'tenggang': case 'grace': case 'pending': case 'hold': case 'paused':
            return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'
        case 'dicabut': case 'revoked': case 'failed': case 'expire': case 'cancel': case 'deny':
            return 'bg-red-500/10 text-red-400 border-red-500/30'
        default: return 'bg-gray-500/10 text-gray-400 border-gray-500/30'
    }
}

/** Pesan galat dari $fetch (statusMessage server) atau fallback. */
export function omoErr(e: any, fallback = 'Terjadi kesalahan'): string {
    return e?.data?.statusMessage || e?.statusMessage || e?.message || fallback
}
