/**
 * Langganan OmoRide lewat Google Play Billing (build Play). Aplikasi membeli lewat Billing Library,
 * lalu mengirim purchaseToken ke POST /api/omoride/billing/play/verify; server memeriksa ke Google
 * Play Developer API (purchases.subscriptionsv2.get), menyimpan hak di omoride_entitlements
 * (source = 'play') dan meng-acknowledge pembelian (wajib ≤ 3 hari atau Google mengembalikan dana).
 * Perpanjangan, masa tenggang, account hold, pembatalan & refund datang lewat RTDN (Pub/Sub push)
 * ke POST /api/omoride/billing/play/rtdn.
 *
 * Rahasia (Pages secret, bukan di repo): GOOGLE_PLAY_SERVICE_ACCOUNT (JSON kunci akun layanan
 * dengan izin "Lihat data keuangan" & "Kelola pesanan dan langganan" di Play Console) dan
 * OMORIDE_RTDN_TOKEN (token acak di URL push Pub/Sub).
 */
import type { H3Event } from 'h3'
import { effectivePlan, type CurrentEntitlement, type PaidPlan } from './plans'

export const PLAY_PACKAGE = 'com.logicsekai.omoride'

/** Produk langganan di Play Console → paket. Base plan (bulanan/tahunan) diatur di Play Console. */
export const PLAY_PRODUCTS: Record<string, PaidPlan> = {
    omoride_plus: 'plus',
    omoride_klub: 'klub',
}

/** Bagian SubscriptionPurchaseV2 yang dipakai. */
export interface PlaySubscription {
    subscriptionState?: string
    linkedPurchaseToken?: string
    acknowledgementState?: string
    externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string }
    lineItems?: Array<{ productId?: string; expiryTime?: string; autoRenewingPlan?: { autoRenewEnabled?: boolean } }>
    testPurchase?: unknown
}

export type PlayStatus = 'active' | 'canceled' | 'grace' | 'hold' | 'expired'

export interface PlayEntitlement {
    plan: PaidPlan
    productId: string
    status: PlayStatus
    expiresMs: number | null
    autoRenew: boolean
}

/**
 * Hak dari status langganan Google; null bila belum berlaku (pembayaran tertunda, produk tidak
 * dikenal). CANCELED = tidak diperpanjang tetapi tetap berlaku sampai expiryTime.
 */
export function playEntitlement(sub: PlaySubscription): PlayEntitlement | null {
    const items = (sub.lineItems ?? []).filter(i => i.productId && PLAY_PRODUCTS[i.productId])
    if (!items.length) return null
    const ms = (t?: string) => (t ? Date.parse(t) : Number.NaN)
    const item = items.reduce((a, b) => ((ms(b.expiryTime) || 0) > (ms(a.expiryTime) || 0) ? b : a))
    const expires = ms(item.expiryTime)
    const status: PlayStatus | null = (() => {
        switch (sub.subscriptionState) {
            case 'SUBSCRIPTION_STATE_ACTIVE': return 'active'
            case 'SUBSCRIPTION_STATE_CANCELED': return 'canceled'
            case 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD': return 'grace'
            case 'SUBSCRIPTION_STATE_ON_HOLD':
            case 'SUBSCRIPTION_STATE_PAUSED': return 'hold'
            case 'SUBSCRIPTION_STATE_EXPIRED': return 'expired'
            default: return null // PENDING, PENDING_PURCHASE_CANCELED, UNSPECIFIED
        }
    })()
    if (!status) return null
    return {
        plan: PLAY_PRODUCTS[item.productId!]!,
        productId: item.productId!,
        status,
        expiresMs: Number.isFinite(expires) ? expires : null,
        autoRenew: status === 'active' && item.autoRenewingPlan?.autoRenewEnabled !== false,
    }
}

/**
 * ID akun tersamar yang diberikan aplikasi saat membeli (setObfuscatedAccountId): SHA-256 dari
 * "omoride:" + userId. Mencegah purchaseToken milik akun lain dipakai (Google tidak menerima PII).
 */
export async function playAccountId(userId: string): Promise<string> {
    const data = new TextEncoder().encode(`omoride:${userId}`)
    const hash = await crypto.subtle.digest('SHA-256', data)
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export interface EntitlementRow extends CurrentEntitlement {
    externalRef?: string | null
    autoRenew?: boolean
    createdMs?: number
}

/**
 * Hak baru untuk akun setelah status Play berubah; null = biarkan hak sekarang. Hak dari Play
 * selalu memperbarui hak Play sebelumnya (token sama atau token lama yang digantikan). Hak dari
 * web/admin yang masih berlaku lebih lama tidak ditimpa; Play yang sudah tidak berlaku tidak
 * pernah menimpa hak lain.
 */
export function mergePlayEntitlement(
    current: EntitlementRow | null | undefined,
    ent: PlayEntitlement,
    tokens: { token: string; linked?: string | null },
    nowMs: number,
) {
    const row = {
        plan: ent.plan,
        source: 'play',
        status: ent.status,
        expiresMs: ent.expiresMs,
        autoRenew: ent.autoRenew,
        externalRef: tokens.token,
    }
    if (!current) return effectivePlan(row, nowMs) === 'free' ? null : row
    const samePlay = current.source === 'play' && (!current.externalRef || current.externalRef === tokens.token || current.externalRef === tokens.linked)
    if (samePlay) return row
    const playActive = effectivePlan(row, nowMs) !== 'free'
    if (!playActive) return null
    if (effectivePlan(current, nowMs) === 'free') return row
    // Hak lain masih berlaku: Play menang bila berlaku lebih lama (admin tanpa batas tetap menang).
    if (current.expiresMs == null) return null
    return (ent.expiresMs ?? 0) > current.expiresMs ? row : null
}

// ---- Google Play Developer API ---------------------------------------------------------------

export function playConfig(event: H3Event) {
    const env = (event.context.cloudflare?.env ?? {}) as Record<string, string>
    return {
        serviceAccount: (env.GOOGLE_PLAY_SERVICE_ACCOUNT || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT || '') as string,
        rtdnToken: (env.OMORIDE_RTDN_TOKEN || process.env.OMORIDE_RTDN_TOKEN || '') as string,
    }
}

let cachedToken: { value: string; expMs: number; email: string } | null = null

function b64url(data: ArrayBuffer | Uint8Array | string): string {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data as ArrayBuffer)
    let s = ''
    for (const b of bytes) s += String.fromCharCode(b)
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Token akses OAuth akun layanan (JWT RS256 → oauth2.googleapis.com/token), disimpan ±55 menit. */
export async function googleAccessToken(serviceAccountJson: string): Promise<string> {
    const sa = JSON.parse(serviceAccountJson) as { client_email: string; private_key: string; token_uri?: string }
    const now = Date.now()
    if (cachedToken && cachedToken.email === sa.client_email && cachedToken.expMs > now + 60_000) return cachedToken.value
    const iat = Math.floor(now / 1000)
    const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
    const claims = b64url(JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/androidpublisher',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat,
        exp: iat + 3600,
    }))
    const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
    const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0))
    const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claims}`))
    const jwt = `${header}.${claims}.${b64url(sig)}`
    const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}`,
    })
    if (!res.ok) throw new Error(`Google OAuth ${res.status}`)
    const json = await res.json() as { access_token: string; expires_in?: number }
    cachedToken = { value: json.access_token, expMs: now + (json.expires_in ?? 3600) * 1000, email: sa.client_email }
    return json.access_token
}

const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE}/purchases`

export async function fetchPlaySubscription(accessToken: string, purchaseToken: string): Promise<PlaySubscription | null> {
    const res = await fetch(`${API}/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (res.status === 404 || res.status === 410) return null
    if (!res.ok) throw new Error(`Play subscriptionsv2 ${res.status}`)
    return await res.json() as PlaySubscription
}

export async function acknowledgePlay(accessToken: string, productId: string, purchaseToken: string): Promise<void> {
    const res = await fetch(`${API}/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: '{}',
    })
    // 400 "already acknowledged" juga dianggap selesai.
    if (!res.ok && res.status !== 400) throw new Error(`Play acknowledge ${res.status}`)
}

/** Isi pesan Pub/Sub RTDN (data base64 → DeveloperNotification). */
export interface DeveloperNotification {
    packageName?: string
    subscriptionNotification?: { notificationType?: number; purchaseToken?: string; subscriptionId?: string }
    voidedPurchaseNotification?: { purchaseToken?: string; productType?: number }
    testNotification?: unknown
}

export function parseRtdn(body: any): DeveloperNotification | null {
    const data = body?.message?.data
    if (typeof data !== 'string') return null
    try {
        const bin = atob(data)
        const json = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))
        return JSON.parse(json) as DeveloperNotification
    } catch {
        return null
    }
}

/** Perbandingan waktu-konstan (token RTDN). */
export function safeEqual(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return diff === 0
}
