/**
 * POST /api/omoride/billing/play/verify — aplikasi (build Play) mengirim pembelian langganan dari
 * Google Play Billing. Body: { purchaseToken, productId }. Server memeriksa ke Google, menautkan
 * token ke akun, memberi hak, dan meng-acknowledge. Juga dipakai untuk "Pulihkan pembelian".
 */
import { eq } from 'drizzle-orm'
import { omoridePlayPurchases } from '~/lib/db/schema'
import {
    PLAY_PRODUCTS, fetchPlaySubscription, googleAccessToken, playAccountId, playConfig,
} from '../../../../omoride/billing-play'
import { syncPlayPurchase } from '../../../../omoride/billing-play-db'

export default defineEventHandler(async (event) => {
    const me = await requireOmoUser(event)
    const db = getOmoDb(event)
    const body = await readBody(event).catch(() => ({}))
    const purchaseToken = String(body?.purchaseToken ?? '')
    const productId = String(body?.productId ?? '')
    if (!purchaseToken || purchaseToken.length > 4096) throw createError({ statusCode: 400, statusMessage: 'purchaseToken tidak valid' })
    if (productId && !PLAY_PRODUCTS[productId]) throw createError({ statusCode: 400, statusMessage: 'Produk tidak dikenal' })

    const { serviceAccount } = playConfig(event)
    if (!serviceAccount) throw createError({ statusCode: 503, statusMessage: 'Google Play Billing belum dikonfigurasi.' })

    // Token yang sudah tertaut ke akun lain tidak boleh dipakai ulang.
    const [owner] = await db.select({ userId: omoridePlayPurchases.userId }).from(omoridePlayPurchases)
        .where(eq(omoridePlayPurchases.purchaseToken, purchaseToken)).limit(1)
    if (owner && owner.userId !== me.id) throw createError({ statusCode: 409, statusMessage: 'Pembelian ini milik akun Logic Sekai lain.' })

    const access = await googleAccessToken(serviceAccount)
    const sub = await fetchPlaySubscription(access, purchaseToken)
    if (!sub) throw createError({ statusCode: 404, statusMessage: 'Pembelian tidak ditemukan di Google Play' })

    const expected = await playAccountId(me.id)
    const given = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId
    if (given && given !== expected) throw createError({ statusCode: 409, statusMessage: 'Pembelian ini dibuat dari akun Logic Sekai lain.' })

    const ent = await syncPlayPurchase(db, access, me.id, purchaseToken, sub, Date.now())
    return {
        status: ent?.status ?? 'pending',
        subscription: await getOmoPlan(event, db, me.id),
    }
})
