import { describe, expect, it } from 'vitest'
import {
    MAX_SENDS_PER_WINDOW,
    RESEND_COOLDOWN_MS,
    RESET_TOKEN_TTL_MS,
    SEND_WINDOW_MS,
    buildResetUrl,
    decideResetSend,
    generateResetToken,
    hashResetToken,
    isResetTokenExpired,
    isValidResetTokenFormat,
    normalizeEmail,
    resetTokenExpiry,
    validateNewPassword,
} from '../../app/lib/password-reset'

const now = 1_800_000_000_000

describe('token reset', () => {
    it('acak 256-bit, hex 64 karakter, tidak berulang', () => {
        const a = generateResetToken()
        const b = generateResetToken()
        expect(a).toMatch(/^[a-f0-9]{64}$/)
        expect(isValidResetTokenFormat(a)).toBe(true)
        expect(a).not.toBe(b)
    })

    it('format token ditolak bila bukan hex 64 huruf kecil', () => {
        expect(isValidResetTokenFormat('')).toBe(false)
        expect(isValidResetTokenFormat('abc')).toBe(false)
        expect(isValidResetTokenFormat('A'.repeat(64))).toBe(false)
        expect(isValidResetTokenFormat('g'.repeat(64))).toBe(false)
        expect(isValidResetTokenFormat('a'.repeat(65))).toBe(false)
        expect(isValidResetTokenFormat(null)).toBe(false)
        expect(isValidResetTokenFormat(123)).toBe(false)
    })

    it('hash SHA-256 deterministik dan berbeda dari token', async () => {
        const t = 'a'.repeat(64)
        const h = await hashResetToken(t)
        expect(h).toMatch(/^[a-f0-9]{64}$/)
        expect(h).not.toBe(t)
        expect(await hashResetToken(t)).toBe(h)
        expect(await hashResetToken('b'.repeat(64))).not.toBe(h)
        // vektor uji SHA-256("abc")
        expect(await hashResetToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    })

    it('tautan reset memakai origin tanpa garis miring ganda', () => {
        const t = 'c'.repeat(64)
        expect(buildResetUrl('https://logicsekai.com/', t)).toBe(`https://logicsekai.com/auth/reset-sandi?token=${t}`)
        expect(buildResetUrl('http://localhost:3000', t)).toBe(`http://localhost:3000/auth/reset-sandi?token=${t}`)
    })
})

describe('kedaluwarsa', () => {
    it('berlaku 30–60 menit', () => {
        expect(RESET_TOKEN_TTL_MS).toBeGreaterThanOrEqual(30 * 60_000)
        expect(RESET_TOKEN_TTL_MS).toBeLessThanOrEqual(60 * 60_000)
        expect(resetTokenExpiry(now)).toBe(now + RESET_TOKEN_TTL_MS)
    })

    it('kedaluwarsa tepat pada batas waktunya', () => {
        const exp = resetTokenExpiry(now)
        expect(isResetTokenExpired(exp, now)).toBe(false)
        expect(isResetTokenExpired(exp, exp - 1)).toBe(false)
        expect(isResetTokenExpired(exp, exp)).toBe(true)
        expect(isResetTokenExpired(exp, exp + 1)).toBe(true)
        expect(isResetTokenExpired(Number.NaN, now)).toBe(true)
    })
})

describe('batas kirim per akun', () => {
    it('permintaan pertama boleh', () => {
        expect(decideResetSend(null, now)).toEqual({ allowed: true, windowStartMs: now, sentInWindow: 1 })
    })

    it('jeda kirim ulang', () => {
        const prev = { lastSentMs: now, windowStartMs: now, sentInWindow: 1 }
        expect(decideResetSend(prev, now + RESEND_COOLDOWN_MS - 1)).toEqual({ allowed: false, reason: 'cooldown' })
        expect(decideResetSend(prev, now + RESEND_COOLDOWN_MS)).toEqual({ allowed: true, windowStartMs: now, sentInWindow: 2 })
    })

    it('maksimal per jendela, lalu jendela baru', () => {
        const prev = { lastSentMs: now + 10 * 60_000, windowStartMs: now, sentInWindow: MAX_SENDS_PER_WINDOW }
        expect(decideResetSend(prev, now + 20 * 60_000)).toEqual({ allowed: false, reason: 'window' })
        const later = now + SEND_WINDOW_MS
        expect(decideResetSend(prev, later)).toEqual({ allowed: true, windowStartMs: later, sentInWindow: 1 })
    })
})

describe('validasi sandi baru', () => {
    it('menerima sandi kuat', () => {
        expect(validateNewPassword('Rahasia123')).toBeNull()
        expect(validateNewPassword('Rahasia123', 'Rahasia123')).toBeNull()
    })

    it('menolak sandi lemah / kosong', () => {
        expect(validateNewPassword('')).toMatch(/harus diisi/)
        expect(validateNewPassword(undefined)).toMatch(/harus diisi/)
        expect(validateNewPassword('Ab1')).toMatch(/minimal 8/)
        expect(validateNewPassword('semuakecil1')).toMatch(/huruf besar/)
        expect(validateNewPassword('SEMUABESAR1')).toMatch(/huruf kecil/)
        expect(validateNewPassword('TanpaAngka')).toMatch(/angka/)
    })

    it('menolak lebih dari 72 byte (batas bcrypt)', () => {
        expect(validateNewPassword('Aa1' + 'x'.repeat(69))).toBeNull()
        expect(validateNewPassword('Aa1' + 'x'.repeat(70))).toMatch(/maksimal/)
    })

    it('konfirmasi harus sama', () => {
        expect(validateNewPassword('Rahasia123', 'Rahasia124')).toMatch(/tidak cocok/)
    })
})

describe('normalisasi email', () => {
    it('trim & huruf kecil', () => {
        expect(normalizeEmail('  Nama@Email.COM ')).toBe('nama@email.com')
    })
    it('menolak yang tidak valid', () => {
        expect(normalizeEmail('')).toBeNull()
        expect(normalizeEmail('bukan-email')).toBeNull()
        expect(normalizeEmail('a@b')).toBeNull()
        expect(normalizeEmail(null)).toBeNull()
        expect(normalizeEmail({})).toBeNull()
    })
})
