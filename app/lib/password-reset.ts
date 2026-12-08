/**
 * Logika murni fitur lupa sandi — tanpa database/H3, dipakai server (API) dan
 * klien (validasi form), serta diuji di tests/unit/password-reset.test.ts.
 *
 *  - Token: 32 byte acak (hex 64 karakter), hanya hash SHA-256-nya yang disimpan.
 *  - Berlaku RESET_TOKEN_TTL_MS (45 menit), sekali pakai.
 *  - Kirim ulang per akun: jeda RESEND_COOLDOWN_MS, maksimal MAX_SENDS_PER_WINDOW per jam.
 */

export const RESET_TOKEN_TTL_MS = 45 * 60_000
export const RESEND_COOLDOWN_MS = 60_000
export const SEND_WINDOW_MS = 60 * 60_000
export const MAX_SENDS_PER_WINDOW = 5

export const PASSWORD_MIN_LENGTH = 8
/** bcrypt hanya memakai 72 byte pertama — tolak yang lebih panjang agar tidak menyesatkan. */
export const PASSWORD_MAX_BYTES = 72

const TOKEN_PATTERN = /^[a-f0-9]{64}$/

function toHex(bytes: Uint8Array): string {
    let s = ''
    for (let i = 0; i < bytes.length; i++) s += bytes[i]!.toString(16).padStart(2, '0')
    return s
}

/** Token reset acak 256-bit (hex huruf kecil). */
export function generateResetToken(): string {
    const bytes = new Uint8Array(32)
    globalThis.crypto.getRandomValues(bytes)
    return toHex(bytes)
}

export function isValidResetTokenFormat(token: unknown): token is string {
    return typeof token === 'string' && TOKEN_PATTERN.test(token)
}

/** hex(SHA-256(token)) — nilai yang disimpan di database. */
export async function hashResetToken(token: string): Promise<string> {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
    return toHex(new Uint8Array(buf))
}

export function resetTokenExpiry(nowMs: number): number {
    return nowMs + RESET_TOKEN_TTL_MS
}

export function isResetTokenExpired(expiresMs: number, nowMs: number): boolean {
    return !Number.isFinite(expiresMs) || expiresMs <= nowMs
}

export interface SendState {
    lastSentMs: number
    windowStartMs: number
    sentInWindow: number
}

export type SendDecision =
    | { allowed: true; windowStartMs: number; sentInWindow: number }
    | { allowed: false; reason: 'cooldown' | 'window' }

/** Boleh kirim email reset lagi untuk akun ini? (batas per akun, di luar batas per IP) */
export function decideResetSend(prev: SendState | null | undefined, nowMs: number): SendDecision {
    if (!prev) return { allowed: true, windowStartMs: nowMs, sentInWindow: 1 }
    if (nowMs - prev.lastSentMs < RESEND_COOLDOWN_MS) return { allowed: false, reason: 'cooldown' }
    if (nowMs - prev.windowStartMs < SEND_WINDOW_MS) {
        if (prev.sentInWindow >= MAX_SENDS_PER_WINDOW) return { allowed: false, reason: 'window' }
        return { allowed: true, windowStartMs: prev.windowStartMs, sentInWindow: prev.sentInWindow + 1 }
    }
    return { allowed: true, windowStartMs: nowMs, sentInWindow: 1 }
}

/**
 * Validasi sandi baru (aturan sama dengan ganti sandi di pengaturan).
 * Balasan: pesan galat berbahasa Indonesia, atau null bila valid.
 */
export function validateNewPassword(password: unknown, confirm?: unknown): string | null {
    if (typeof password !== 'string' || password.length === 0) return 'Sandi baru harus diisi'
    if (password.length < PASSWORD_MIN_LENGTH) return `Sandi minimal ${PASSWORD_MIN_LENGTH} karakter`
    if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return `Sandi maksimal ${PASSWORD_MAX_BYTES} karakter`
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
        return 'Sandi harus berisi huruf kecil, huruf besar, dan angka'
    }
    if (confirm !== undefined && confirm !== password) return 'Konfirmasi sandi tidak cocok'
    return null
}

export function normalizeEmail(email: unknown): string | null {
    if (typeof email !== 'string') return null
    const e = email.trim().toLowerCase()
    if (e.length < 3 || e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null
    return e
}

export function buildResetUrl(origin: string, token: string): string {
    return `${origin.replace(/\/+$/, '')}/auth/reset-sandi?token=${token}`
}
