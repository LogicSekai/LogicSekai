/**
 * GET /api/admin/omoride/play-purchases?q= — pembelian langganan Google Play (terbaru dulu, maks. 300).
 * purchaseToken dipotong; token utuh tidak pernah dikirim ke panel.
 */
import { desc, eq, like, or } from 'drizzle-orm'
import { omoridePlayPurchases, users } from '~/lib/db/schema'
import { cleanSearch, maskToken } from '../../../omoride/admin'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const search = cleanSearch(getQuery(event).q)
    const rows = await db.select({ p: omoridePlayPurchases, username: users.username, name: users.name })
        .from(omoridePlayPurchases)
        .innerJoin(users, eq(users.id, omoridePlayPurchases.userId))
        .where(search ? or(like(users.username, `%${search}%`), like(omoridePlayPurchases.productId, `%${search}%`)) : undefined)
        .orderBy(desc(omoridePlayPurchases.updatedMs))
        .limit(300)
    return {
        purchases: rows.map((r: any) => ({
            token: maskToken(r.p.purchaseToken),
            linkedToken: r.p.linkedToken ? maskToken(r.p.linkedToken) : null,
            username: r.username as string,
            name: r.name as string,
            productId: r.p.productId as string,
            state: r.p.state as string,
            expiresMs: r.p.expiresMs as number | null,
            acknowledged: !!r.p.acknowledged,
            createdMs: r.p.createdMs as number,
            updatedMs: r.p.updatedMs as number,
        })),
    }
})
