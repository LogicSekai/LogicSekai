import { describe, expect, it } from 'vitest'
import { cleanSearch, entitlementState, flagOn, maskToken, mergeCloudUsage, normalizeSource, pageOf, parsePaging, summarizeEntitlements } from '../../server/omoride/admin'
import { GRACE_MS } from '../../server/omoride/plans'

const now = 1_800_000_000_000

describe('summarizeEntitlements', () => {
    it('menghitung pelanggan aktif per paket & sumber, sisanya tidak berlaku', () => {
        const s = summarizeEntitlements([
            { plan: 'plus', status: 'active', expiresMs: now + 1, source: 'web' },
            { plan: 'klub', status: 'active', expiresMs: null, source: 'admin' },
            { plan: 'plus', status: 'active', expiresMs: now + 10, source: 'play' },
            { plan: 'plus', status: 'grace', expiresMs: now - 1, source: 'play' }, // masih dalam tenggang
            { plan: 'plus', status: 'active', expiresMs: now - 1, source: 'web' }, // kedaluwarsa
            { plan: 'klub', status: 'revoked', expiresMs: null, source: 'play' },
            { plan: 'plus', status: 'hold', expiresMs: now + 1, source: 'play' },
            { plan: 'plus', status: 'active', expiresMs: null, source: 'promo' },
        ], now)
        expect(s.active).toBe(5)
        expect(s.byPlan).toEqual({ plus: 4, klub: 1 })
        expect(s.bySource).toEqual({ admin: 1, web: 1, play: 2, lainnya: 1 })
        expect(s.inactive).toBe(3)
    })

    it('kosong', () => {
        expect(summarizeEntitlements([], now)).toEqual({ active: 0, byPlan: { plus: 0, klub: 0 }, bySource: { admin: 0, web: 0, play: 0, lainnya: 0 }, inactive: 0 })
    })
})

describe('entitlementState', () => {
    it('membedakan aktif, tenggang, kedaluwarsa, dicabut, hold', () => {
        expect(entitlementState({ plan: 'plus', status: 'active', expiresMs: null }, now)).toBe('aktif')
        expect(entitlementState({ plan: 'plus', status: 'active', expiresMs: now + 1 }, now)).toBe('aktif')
        expect(entitlementState({ plan: 'plus', status: 'grace', expiresMs: now + 1 }, now)).toBe('tenggang')
        expect(entitlementState({ plan: 'plus', status: 'grace', expiresMs: now - 1 }, now)).toBe('tenggang')
        expect(entitlementState({ plan: 'plus', status: 'grace', expiresMs: now - GRACE_MS - 1 }, now)).toBe('kedaluwarsa')
        expect(entitlementState({ plan: 'plus', status: 'active', expiresMs: now - 1 }, now)).toBe('kedaluwarsa')
        expect(entitlementState({ plan: 'plus', status: 'revoked', expiresMs: null }, now)).toBe('dicabut')
        expect(entitlementState({ plan: 'plus', status: 'hold', expiresMs: now + 1 }, now)).toBe('hold')
    })
})

describe('maskToken', () => {
    it('tidak pernah menampilkan token utuh', () => {
        const tok = 'abcdefghijklmnopqrstuvwxyz0123456789'
        const m = maskToken(tok)
        expect(m).toBe('abcdef…456789')
        expect(m).not.toContain('mnop')
        expect(maskToken('short')).toBe('sh…')
        expect(maskToken(null)).toBe('')
    })
})

describe('cleanSearch & parsePaging & flagOn & normalizeSource', () => {
    it('membersihkan kueri pencarian', () => {
        expect(cleanSearch('  @omoride_review ')).toBe('omoride_review')
        expect(cleanSearch('a\u0000b\n')).toBe('ab')
        expect(cleanSearch(undefined)).toBe('')
        expect(cleanSearch('x'.repeat(100))).toHaveLength(60)
    })

    it('halaman & ukuran dibatasi', () => {
        expect(parsePaging({})).toEqual({ page: 1, pageSize: 50, offset: 0 })
        expect(parsePaging({ page: '3', pageSize: '20' })).toEqual({ page: 3, pageSize: 20, offset: 40 })
        expect(parsePaging({ page: '-2', pageSize: '999' })).toEqual({ page: 1, pageSize: 100, offset: 0 })
    })

    it('flag env', () => {
        expect(flagOn('1')).toBe(true)
        expect(flagOn('true')).toBe(true)
        expect(flagOn('')).toBe(false)
        expect(flagOn('0')).toBe(false)
        expect(flagOn(undefined)).toBe(false)
    })

    it('sumber tidak dikenal = lainnya', () => {
        expect(normalizeSource('play')).toBe('play')
        expect(normalizeSource('promo')).toBe('lainnya')
        expect(normalizeSource(null)).toBe('lainnya')
    })
})

describe('mergeCloudUsage', () => {
    it('menggabungkan perjalanan & foto per akun, urut byte terbanyak', () => {
        const out = mergeCloudUsage(
            [{ userId: 'a', n: 2, bytes: 100, lastMs: 10 }, { userId: 'b', n: '1', bytes: '5000', lastMs: '20' }],
            [{ userId: 'a', n: 3, bytes: 9000, lastMs: 30 }, { userId: 'c', n: 1, bytes: 10, lastMs: null }],
        )
        expect(out.map(u => u.userId)).toEqual(['a', 'b', 'c'])
        expect(out[0]).toEqual({ userId: 'a', trips: 2, moments: 3, bytes: 9100, lastMs: 30 })
        expect(out[1]).toEqual({ userId: 'b', trips: 1, moments: 0, bytes: 5000, lastMs: 20 })
        expect(out[2]).toEqual({ userId: 'c', trips: 0, moments: 1, bytes: 10, lastMs: null })
    })
})

describe('pageOf', () => {
    it('menghitung halaman dan membatasi ke yang ada', () => {
        expect(pageOf('2', 120, 50)).toEqual({ page: 2, pages: 3, offset: 50 })
        expect(pageOf('99', 120, 50)).toEqual({ page: 3, pages: 3, offset: 100 })
        expect(pageOf('2', 50, 50)).toEqual({ page: 1, pages: 1, offset: 0 })
        for (const raw of [undefined, 'abc', '0', '-3']) expect(pageOf(raw, 0, 50)).toEqual({ page: 1, pages: 1, offset: 0 })
    })
})
