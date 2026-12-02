/** GET /api/admin/omoride/convoys?status=active|ended — konvoi (terbaru dulu, maks. 200). */
import { desc, eq, sql } from 'drizzle-orm'
import { omorideConvoyMembers, omorideConvoys, users } from '~/lib/db/schema'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const status = getQuery(event).status === 'ended' ? 'ended' : 'active'
    const memberCount = sql<number>`(select count(*) from ${omorideConvoyMembers} where ${omorideConvoyMembers.convoyId} = ${omorideConvoys.id} and ${omorideConvoyMembers.leftMs} is null)`
    const rows = await db.select({ c: omorideConvoys, leaderUsername: users.username, leaderName: users.name, members: memberCount })
        .from(omorideConvoys)
        .innerJoin(users, eq(users.id, omorideConvoys.leaderId))
        .where(eq(omorideConvoys.status, status))
        .orderBy(desc(omorideConvoys.createdMs))
        .limit(200)
    return {
        convoys: rows.map((r: any) => ({
            id: r.c.id as string,
            code: r.c.code as string,
            name: r.c.name as string,
            status: r.c.status as string,
            leaderUsername: r.leaderUsername as string,
            leaderName: r.leaderName as string,
            members: Number(r.members ?? 0),
            destination: (r.c.destName || (r.c.destLat != null && r.c.destLng != null
                ? `${Number(r.c.destLat).toFixed(4)}, ${Number(r.c.destLng).toFixed(4)}` : null)) as string | null,
            createdMs: r.c.createdMs as number,
            endedMs: r.c.endedMs as number | null,
        })),
    }
})
