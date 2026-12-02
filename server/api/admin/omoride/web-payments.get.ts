/** GET /api/admin/omoride/web-payments?q=&status= — pembayaran langganan lewat web (Midtrans), maks. 300. */
import { and, desc, eq, like, or } from 'drizzle-orm'
import { omoridePayments, users } from '~/lib/db/schema'
import { cleanSearch } from '../../../omoride/admin'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const q = getQuery(event)
    const search = cleanSearch(q.q)
    const status = typeof q.status === 'string' && /^[a-z_]{1,20}$/.test(q.status) ? q.status : ''
    const rows = await db.select({ p: omoridePayments, username: users.username, name: users.name })
        .from(omoridePayments)
        .innerJoin(users, eq(users.id, omoridePayments.userId))
        .where(and(
            search ? or(like(users.username, `%${search}%`), like(omoridePayments.id, `%${search}%`)) : undefined,
            status ? eq(omoridePayments.status, status) : undefined,
        ))
        .orderBy(desc(omoridePayments.createdMs))
        .limit(300)
    return {
        payments: rows.map((r: any) => ({
            orderId: r.p.id as string,
            username: r.username as string,
            name: r.name as string,
            plan: r.p.plan as string,
            period: r.p.period as string,
            amount: r.p.amount as number,
            status: r.p.status as string,
            paymentType: r.p.paymentType as string | null,
            createdMs: r.p.createdMs as number,
            paidMs: r.p.paidMs as number | null,
        })),
    }
})
