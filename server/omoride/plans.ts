/**
 * Paket langganan OmoRide dan batasnya (logika murni, dipakai server & dikirim ke aplikasi).
 * Rencana lengkap: OmoRide docs/rencana-langganan.md.
 *
 * Selama pembayaran belum dibuka, `enforced = false`: SEMUA pengguna mendapat batas "legacy" (sama
 * dengan perilaku sebelum ada langganan), jadi tidak ada fitur yang tiba-tiba berkurang. Sakelar:
 * env `NUXT_OMORIDE_PLANS_ENFORCED=1`.
 */
export type OmoPlan = 'free' | 'plus' | 'klub'
export const OMO_PLANS: readonly OmoPlan[] = ['free', 'plus', 'klub']

export interface OmoLimits {
    /** Anggota per konvoi yang dipimpin (dihitung dari paket leader). */
    convoyMembers: number
    /** Konvoi aktif yang boleh dipimpin sekaligus. */
    convoysLed: number
    /** Foto momen per perjalanan (aplikasi). */
    momentsPerTrip: number
    /** Foto slideshow layar motor (aplikasi). */
    slideshowPhotos: number
    /** Tinggi maksimum video perjalanan (1280 = 720×1280, 1920 = 1080×1920). */
    videoMaxHeight: number
    /** Video dalam format selain 9:16, tema gelap, tanpa label. */
    videoPro: boolean
    /** Laporan PDF/CSV rentang bebas + kop perusahaan (gratis: 1 bulan terakhir). */
    reportsFull: boolean
    /** Palet warna tambahan layar motor. */
    extraThemes: boolean
    /** Cadangan & sinkron cloud. */
    cloudSync: boolean
    /** Pesan & peringatan konvoi dibacakan (TTS) ke helm Bluetooth. */
    convoyVoice: boolean
    /** Pemberhentian per rencana touring multi-titik (1 = hanya satu tujuan). */
    tourStops: number
    /** Statistik baterai & biaya lengkap (gratis: ringkasan bulan ini). */
    energyStats: boolean
    /** Aplikasi yang notifikasinya tampil di layar motor ([UNLIMITED] = tanpa batas). */
    notifyApps: number
    /** Video YouTube/Web di halaman utama layar motor (layar terbagi). */
    homeVideo: boolean
    /** Peta offline (area/rute) yang boleh tersimpan ([UNLIMITED] = tanpa batas). */
    offlineMaps: number
    /** Rekap tahunan yang bisa dibagikan/disimpan (rekap bulanan tetap gratis). */
    yearRecap: boolean
    /** Buku servis lanjutan: foto nota & ekspor PDF/CSV (jadwal & pengingat tetap gratis). */
    serviceBook: boolean
    /** Rute GPX impor yang boleh tersimpan ([UNLIMITED] = tanpa batas). */
    gpxRoutes: number
    /** Riwayat tekanan ban yang bisa dilihat, dalam hari (peringatan ban tetap gratis). */
    tireHistoryDays: number
    /** Semua template & warna stiker PNG, tanpa tanda OmoRide (template dasar gratis). */
    stickersPro: boolean
    /** Tata letak Plus kolom kiri halaman utama layar motor (Klasik, Berkendara & Navigasi gratis). */
    homeWidgets: boolean
    /** Klakson Khusus: soundboard empat arah di joystick setang. */
    hornBoard: boolean
}

/** Batas angka "tanpa batas" (JSON tidak punya Infinity); aplikasi membaca angka negatif sebagai tanpa batas. */
export const UNLIMITED = -1

/** Batas angka yang lebih longgar, dengan [UNLIMITED] mengalahkan angka apa pun. */
export function looserCount(a: number, b: number): number {
    if (a < 0 || b < 0) return UNLIMITED
    return Math.max(a, b)
}

export const PLAN_LIMITS: Record<OmoPlan, OmoLimits> = {
    free: { convoyMembers: 5, convoysLed: 1, momentsPerTrip: 5, slideshowPhotos: 10, videoMaxHeight: 1280, videoPro: false, reportsFull: false, extraThemes: false, cloudSync: false, convoyVoice: false, tourStops: 1, energyStats: false,
        notifyApps: 1, homeVideo: false, offlineMaps: 1, yearRecap: false, serviceBook: false, gpxRoutes: 1, tireHistoryDays: 30, stickersPro: false, homeWidgets: false, hornBoard: false },
    plus: { convoyMembers: 30, convoysLed: 3, momentsPerTrip: 20, slideshowPhotos: 30, videoMaxHeight: 1920, videoPro: true, reportsFull: true, extraThemes: true, cloudSync: true, convoyVoice: true, tourStops: 10, energyStats: true,
        notifyApps: UNLIMITED, homeVideo: true, offlineMaps: UNLIMITED, yearRecap: true, serviceBook: true, gpxRoutes: UNLIMITED, tireHistoryDays: 1095, stickersPro: true, homeWidgets: true, hornBoard: true },
    klub: { convoyMembers: 50, convoysLed: 10, momentsPerTrip: 20, slideshowPhotos: 60, videoMaxHeight: 1920, videoPro: true, reportsFull: true, extraThemes: true, cloudSync: true, convoyVoice: true, tourStops: 20, energyStats: true,
        notifyApps: UNLIMITED, homeVideo: true, offlineMaps: UNLIMITED, yearRecap: true, serviceBook: true, gpxRoutes: UNLIMITED, tireHistoryDays: 1095, stickersPro: true, homeWidgets: true, hornBoard: true },
}

/** Batas sebelum langganan diberlakukan = perilaku lama (tidak ada yang berkurang). */
export const LEGACY_LIMITS: OmoLimits = {
    convoyMembers: 30, convoysLed: 3, momentsPerTrip: 20, slideshowPhotos: 30, videoMaxHeight: 1280,
    videoPro: false, reportsFull: true, extraThemes: false, cloudSync: false, convoyVoice: false, tourStops: 1, energyStats: false,
    // Sama dengan perilaku aplikasi saat kunci ini belum dikirim server: gratis 1 / terkunci.
    notifyApps: 1, homeVideo: false, offlineMaps: 1, yearRecap: false, serviceBook: false, gpxRoutes: 1, tireHistoryDays: 30, stickersPro: false, homeWidgets: false, hornBoard: false,
}

export interface EntitlementRow {
    plan: string
    status: string
    expiresMs: number | null
}

/** Masa tenggang setelah kedaluwarsa (mis. pembayaran ulang terlambat beberapa jam). */
export const GRACE_MS = 3 * 24 * 60 * 60_000

/** Paket yang berlaku sekarang dari baris hak (null = gratis). */
export function effectivePlan(row: EntitlementRow | null | undefined, nowMs: number): OmoPlan {
    if (!row) return 'free'
    if (!OMO_PLANS.includes(row.plan as OmoPlan) || row.plan === 'free') return 'free'
    // Dicabut (refund), account hold / dijeda, atau kedaluwarsa (Google Play) = gratis.
    if (row.status === 'revoked' || row.status === 'hold' || row.status === 'expired') return 'free'
    if (row.expiresMs == null) return row.plan as OmoPlan
    const limit = row.status === 'grace' ? row.expiresMs + GRACE_MS : row.expiresMs
    return nowMs < limit ? (row.plan as OmoPlan) : 'free'
}

/** Batas yang berlaku: legacy selama belum diberlakukan, kecuali paket berbayar yang lebih longgar. */
export function limitsFor(plan: OmoPlan, enforced: boolean): OmoLimits {
    if (enforced) return PLAN_LIMITS[plan]
    if (plan === 'free') return LEGACY_LIMITS
    // Pelanggan (mis. beta dari admin) mendapat yang terbaik dari keduanya.
    const p = PLAN_LIMITS[plan]
    const l = LEGACY_LIMITS
    return {
        convoyMembers: Math.max(p.convoyMembers, l.convoyMembers),
        convoysLed: Math.max(p.convoysLed, l.convoysLed),
        momentsPerTrip: Math.max(p.momentsPerTrip, l.momentsPerTrip),
        slideshowPhotos: Math.max(p.slideshowPhotos, l.slideshowPhotos),
        videoMaxHeight: Math.max(p.videoMaxHeight, l.videoMaxHeight),
        videoPro: p.videoPro || l.videoPro,
        reportsFull: p.reportsFull || l.reportsFull,
        extraThemes: p.extraThemes || l.extraThemes,
        cloudSync: p.cloudSync || l.cloudSync,
        convoyVoice: p.convoyVoice || l.convoyVoice,
        tourStops: Math.max(p.tourStops, l.tourStops),
        energyStats: p.energyStats || l.energyStats,
        notifyApps: looserCount(p.notifyApps, l.notifyApps),
        homeVideo: p.homeVideo || l.homeVideo,
        offlineMaps: looserCount(p.offlineMaps, l.offlineMaps),
        yearRecap: p.yearRecap || l.yearRecap,
        serviceBook: p.serviceBook || l.serviceBook,
        gpxRoutes: looserCount(p.gpxRoutes, l.gpxRoutes),
        tireHistoryDays: Math.max(p.tireHistoryDays, l.tireHistoryDays),
        stickersPro: p.stickersPro || l.stickersPro,
        homeWidgets: p.homeWidgets || l.homeWidgets,
        hornBoard: p.hornBoard || l.hornBoard,
    }
}

export function plansEnforced(raw: unknown): boolean {
    return raw === true || raw === 1 || raw === '1' || raw === 'true'
}

// ---- Harga & perpanjangan (pembayaran web / Midtrans) -------------------------------------------

export type OmoPeriod = 'month' | 'year'
export type PaidPlan = Exclude<OmoPlan, 'free'>

/** Harga dalam Rupiah (sama dengan docs/rencana-langganan.md & halaman OmoRide Plus). */
export const PLAN_PRICES: Record<PaidPlan, Record<OmoPeriod, number>> = {
    plus: { month: 19_000, year: 149_000 },
    klub: { month: 49_000, year: 449_000 },
}
export const PERIOD_DAYS: Record<OmoPeriod, number> = { month: 30, year: 365 }
const DAY_MS = 24 * 60 * 60_000

export interface CurrentEntitlement extends EntitlementRow {
    source: string
}

/**
 * Masa berlaku baru setelah pembayaran [plan]/[period] berhasil. Paket yang sama dan masih
 * aktif (web/admin bertenggat) ditambahkan ke sisa waktunya; paket berbeda / sudah habis mulai
 * dari sekarang. Langganan Google Play yang aktif tidak boleh ditimpa (lihat [canBuyOnWeb]).
 */
export function extendEntitlement(current: CurrentEntitlement | null | undefined, plan: PaidPlan, period: OmoPeriod, nowMs: number) {
    const add = PERIOD_DAYS[period] * DAY_MS
    const active = current && effectivePlan(current, nowMs) === plan && current.expiresMs != null && current.expiresMs > nowMs
    const base = active ? current!.expiresMs! : nowMs
    return { plan, expiresMs: base + add }
}

/** Pembelian lewat web ditolak bila masih ada langganan Google Play yang berjalan. */
export function canBuyOnWeb(current: CurrentEntitlement | null | undefined, nowMs: number): boolean {
    if (!current || current.source !== 'play') return true
    return effectivePlan(current, nowMs) === 'free'
}
