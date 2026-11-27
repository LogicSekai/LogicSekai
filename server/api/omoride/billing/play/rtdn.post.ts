/**
 * POST /api/omoride/billing/play/rtdn?token=… — Real-time developer notifications Google Play
 * (langganan Pub/Sub tipe push). Perpanjangan, masa tenggang, account hold, pembatalan, kedaluwarsa
 * dan refund memperbarui hak langganan. Token di URL = secret OMORIDE_RTDN_TOKEN.
 *
 * Balasan 2xx = pesan selesai; 5xx = Pub/Sub mengirim ulang (galat sementara Google API).
 */
import { eq } from 'drizzle-orm'
import { omoridePlayPurchases } from '~/lib/db/schema'
import {
    PLAY_PACKAGE, fetchPlaySubscription, googleAccessToken, parseRtdn, playConfig, safeEqual,
} from '../../../../omoride/billing-play'
import { revokePlayPurchase, syncPlayPurchase } from '../../../../omoride/billing-play-db'

export default defineEventHandler(async (event) => {
    const { serviceAccount, rtdnToken } = playConfig(event)
    const token = String(getQuery(event).token ?? '')
    if (!rtdnToken || !safeEqual(token, rtdnToken)) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

    const note = parseRtdn(await readBody(event).catch(() => null))
    if (!note) return { ok: true, ignored: 'bad-message' }
    if (note.testNotification) return { ok: true, test: true }
    if (note.packageName && note.packageName !== PLAY_PACKAGE) return { ok: true, ignored: 'package' }

    const db = getOmoDb(event)
    const now = Date.now()

    if (note.voidedPurchaseNotification?.purchaseToken) {
        await revokePlayPurchase(db, note.voidedPurchaseNotification.purchaseToken, now)
        return { ok: true }
    }

    const purchaseToken = note.subscriptionNotification?.purchaseToken
    if (!purchaseToken) return { ok: true, ignored: 'type' }
    if (!serviceAccount) throw createError({ statusCode: 503, statusMessage: 'Google Play Billing belum dikonfigurasi.' })

    const access = await googleAccessToken(serviceAccount)
    const sub = await fetchPlaySubscription(access, purchaseToken)
    if (!sub) return { ok: true, ignored: 'not-found' }

    const findUser = async (t: string) => (await db.select({ userId: omoridePlayPurchases.userId }).from(omoridePlayPurchases)
        .where(eq(omoridePlayPurchases.purchaseToken, t)).limit(1))[0]?.userId as string | undefined
    // Token baru hasil upgrade / berlangganan ulang menunjuk token lama lewat linkedPurchaseToken.
    const userId = await findUser(purchaseToken) ?? (sub.linkedPurchaseToken ? await findUser(sub.linkedPurchaseToken) : undefined)
    // Belum tertaut (aplikasi belum sempat memanggil /verify): aplikasi akan menautkannya nanti.
    if (!userId) return { ok: true, ignored: 'unlinked' }

    const ent = await syncPlayPurchase(db, access, userId, purchaseToken, sub, now)
    return { ok: true, status: ent?.status ?? null }
})
