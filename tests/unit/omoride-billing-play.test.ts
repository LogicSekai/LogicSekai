import { describe, expect, it } from 'vitest'
import { effectivePlan } from '../../server/omoride/plans'
import { mergePlayEntitlement, parseRtdn, playAccountId, playEntitlement, safeEqual } from '../../server/omoride/billing-play'

const now = Date.parse('2026-11-27T12:00:00Z')
const later = '2026-12-27T12:00:00Z'
const sub = (state: string, extra: Record<string, unknown> = {}) => ({
    subscriptionState: state,
    lineItems: [{ productId: 'omoride_plus', expiryTime: later, autoRenewingPlan: { autoRenewEnabled: true } }],
    ...extra,
})

describe('playEntitlement', () => {
    it('status Google → status hak', () => {
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_ACTIVE'))).toMatchObject({ plan: 'plus', status: 'active', autoRenew: true, expiresMs: Date.parse(later) })
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_CANCELED'))).toMatchObject({ status: 'canceled', autoRenew: false })
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_IN_GRACE_PERIOD'))?.status).toBe('grace')
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_ON_HOLD'))?.status).toBe('hold')
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_EXPIRED'))?.status).toBe('expired')
        expect(playEntitlement(sub('SUBSCRIPTION_STATE_PENDING'))).toBeNull()
    })

    it('produk tidak dikenal diabaikan; Klub dikenali', () => {
        expect(playEntitlement({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId: 'lain', expiryTime: later }] })).toBeNull()
        expect(playEntitlement({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId: 'omoride_klub', expiryTime: later }] })?.plan).toBe('klub')
    })

    it('account hold & kedaluwarsa = gratis walau tanggal masih ke depan', () => {
        expect(effectivePlan({ plan: 'plus', status: 'hold', expiresMs: now + 1000 }, now)).toBe('free')
        expect(effectivePlan({ plan: 'plus', status: 'expired', expiresMs: now + 1000 }, now)).toBe('free')
        expect(effectivePlan({ plan: 'plus', status: 'canceled', expiresMs: now + 1000 }, now)).toBe('plus')
    })
})

describe('mergePlayEntitlement', () => {
    const active = playEntitlement(sub('SUBSCRIPTION_STATE_ACTIVE'))!
    const expired = playEntitlement(sub('SUBSCRIPTION_STATE_EXPIRED'))!

    it('tanpa hak: Play aktif diberikan, Play tidak berlaku diabaikan', () => {
        expect(mergePlayEntitlement(null, active, { token: 't1' }, now)).toMatchObject({ source: 'play', externalRef: 't1', status: 'active' })
        expect(mergePlayEntitlement(null, expired, { token: 't1' }, now)).toBeNull()
    })

    it('hak Play sebelumnya (token sama atau token lama) selalu diperbarui, termasuk kedaluwarsa', () => {
        const cur = { plan: 'plus', source: 'play', status: 'active', expiresMs: now + 1, externalRef: 't1' }
        expect(mergePlayEntitlement(cur, expired, { token: 't1' }, now)?.status).toBe('expired')
        expect(mergePlayEntitlement(cur, active, { token: 't2', linked: 't1' }, now)?.externalRef).toBe('t2')
    })

    it('hak web/admin yang berlaku lebih lama tidak ditimpa', () => {
        const web = { plan: 'plus', source: 'web', status: 'active', expiresMs: Date.parse(later) + 86_400_000, externalRef: 'OMO-1' }
        expect(mergePlayEntitlement(web, active, { token: 't1' }, now)).toBeNull()
        const shortWeb = { ...web, expiresMs: now + 1000 }
        expect(mergePlayEntitlement(shortWeb, active, { token: 't1' }, now)?.source).toBe('play')
        const admin = { plan: 'klub', source: 'admin', status: 'active', expiresMs: null }
        expect(mergePlayEntitlement(admin, active, { token: 't1' }, now)).toBeNull()
        const oldWeb = { ...web, expiresMs: now - 1000 }
        expect(mergePlayEntitlement(oldWeb, active, { token: 't1' }, now)?.source).toBe('play')
        expect(mergePlayEntitlement(web, expired, { token: 't1' }, now)).toBeNull()
    })
})

describe('RTDN & akun', () => {
    it('parse pesan Pub/Sub', () => {
        const data = btoa(JSON.stringify({ packageName: 'com.logicsekai.omoride', subscriptionNotification: { notificationType: 2, purchaseToken: 'abc' } }))
        expect(parseRtdn({ message: { data } })?.subscriptionNotification?.purchaseToken).toBe('abc')
        expect(parseRtdn({})).toBeNull()
        expect(parseRtdn({ message: { data: '!!!' } })).toBeNull()
    })

    it('ID akun tersamar stabil 64 hex & token dibandingkan aman', async () => {
        const a = await playAccountId('user-1')
        expect(a).toMatch(/^[0-9a-f]{64}$/)
        expect(await playAccountId('user-1')).toBe(a)
        expect(await playAccountId('user-2')).not.toBe(a)
        expect(safeEqual('abc', 'abc')).toBe(true)
        expect(safeEqual('abc', 'abd')).toBe(false)
        expect(safeEqual('', '')).toBe(false)
    })
})
