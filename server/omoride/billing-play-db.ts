/**
 * Bagian basis data langganan Google Play (dipisah dari billing-play.ts yang murni & dites).
 */
import { eq } from 'drizzle-orm'
import { omorideEntitlements, omoridePlayPurchases } from '~/lib/db/schema'
import { acknowledgePlay, mergePlayEntitlement, playEntitlement, type PlayEntitlement, type PlaySubscription } from './billing-play'

/**
 * Simpan status [sub] untuk [userId]: baris purchaseToken + hak langganan. Acknowledge bila perlu.
 * Mengembalikan hak dari Play (null = belum berlaku, mis. pembayaran tertunda).
 */
export async function syncPlayPurchase(
    db: any, accessToken: string, userId: string, purchaseToken: string, sub: PlaySubscription, nowMs: number,
): Promise<PlayEntitlement | null> {
    const ent = playEntitlement(sub)
    const productId = ent?.productId ?? sub.lineItems?.[0]?.productId ?? 'unknown'
    const [existing] = await db.select().from(omoridePlayPurchases).where(eq(omoridePlayPurchases.purchaseToken, purchaseToken)).limit(1)
    let acknowledged = !!existing?.acknowledged || sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'
    if (ent && !acknowledged && (ent.status === 'active' || ent.status === 'grace' || ent.status === 'canceled')) {
        await acknowledgePlay(accessToken, ent.productId, purchaseToken)
        acknowledged = true
    }
    const purchase = {
        purchaseToken,
        userId,
        productId,
        linkedToken: sub.linkedPurchaseToken ?? null,
        state: sub.subscriptionState ?? 'UNKNOWN',
        expiresMs: ent?.expiresMs ?? null,
        acknowledged,
        createdMs: existing?.createdMs ?? nowMs,
        updatedMs: nowMs,
    }
    await db.insert(omoridePlayPurchases).values(purchase).onConflictDoUpdate({ target: omoridePlayPurchases.purchaseToken, set: purchase })
    if (!ent) return null
    const [current] = await db.select().from(omorideEntitlements).where(eq(omorideEntitlements.userId, userId)).limit(1)
    const next = mergePlayEntitlement(current ?? null, ent, { token: purchaseToken, linked: sub.linkedPurchaseToken }, nowMs)
    if (next) {
        const row = { userId, ...next, note: null, createdMs: current?.createdMs ?? nowMs, updatedMs: nowMs }
        await db.insert(omorideEntitlements).values(row).onConflictDoUpdate({ target: omorideEntitlements.userId, set: row })
    }
    return ent
}

/** Refund / pembelian dibatalkan Google (voided): cabut hak bila hak sekarang berasal dari token ini. */
export async function revokePlayPurchase(db: any, purchaseToken: string, nowMs: number): Promise<void> {
    const [purchase] = await db.select().from(omoridePlayPurchases).where(eq(omoridePlayPurchases.purchaseToken, purchaseToken)).limit(1)
    if (!purchase) return
    await db.update(omoridePlayPurchases).set({ state: 'VOIDED', updatedMs: nowMs }).where(eq(omoridePlayPurchases.purchaseToken, purchaseToken))
    const [current] = await db.select().from(omorideEntitlements).where(eq(omorideEntitlements.userId, purchase.userId)).limit(1)
    if (current?.source === 'play' && current.externalRef === purchaseToken) {
        await db.update(omorideEntitlements).set({ status: 'revoked', autoRenew: false, updatedMs: nowMs }).where(eq(omorideEntitlements.userId, purchase.userId))
    }
}
