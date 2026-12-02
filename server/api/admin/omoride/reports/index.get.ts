/** GET /api/admin/omoride/reports?all=1&type= — laporan jalan (default hanya yang masih aktif), maks. 300. */
import { and, desc, eq, gt } from 'drizzle-orm'
import { omorideReports, users } from '~/lib/db/schema'
import { OMO_REPORT_TYPES } from '../../../../utils/omoride'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const q = getQuery(event)
    const now = Date.now()
    const all = q.all === '1' || q.all === 'true'
    const type = (OMO_REPORT_TYPES as readonly string[]).includes(String(q.type)) ? String(q.type) : ''
    const rows = await db.select({ r: omorideReports, username: users.username })
        .from(omorideReports)
        .innerJoin(users, eq(users.id, omorideReports.userId))
        .where(and(all ? undefined : gt(omorideReports.expiresMs, now), type ? eq(omorideReports.type, type) : undefined))
        .orderBy(desc(omorideReports.createdMs))
        .limit(300)
    return {
        reports: rows.map((x: any) => ({
            id: x.r.id as string,
            type: x.r.type as string,
            lat: x.r.lat as number,
            lng: x.r.lng as number,
            note: x.r.note as string | null,
            isPublic: !!x.r.isPublic,
            convoyId: x.r.convoyId as string | null,
            username: x.username as string,
            confirms: Number(x.r.confirms ?? 0),
            clears: Number(x.r.clears ?? 0),
            createdMs: x.r.createdMs as number,
            expiresMs: x.r.expiresMs as number,
            active: x.r.expiresMs > now,
        })),
    }
})
