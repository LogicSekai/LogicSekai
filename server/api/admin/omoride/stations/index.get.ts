/** GET /api/admin/omoride/stations?status=&q= — POI tempat isi daya, maks. 300 terbaru, plus jumlah per status. */
import { and, desc, eq, like, sql } from 'drizzle-orm'
import { omorideStations as s, users } from '~/lib/db/schema'
import { cleanSearch } from '../../../../omoride/admin'
import { STATION_STATUSES, stationDto } from '../../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const q = getQuery(event)
    const status = STATION_STATUSES.find((x) => x === q.status) ?? 'pending'
    const search = cleanSearch(q.q)
    const [rows, counts] = await Promise.all([
        db.select({ s, username: users.username }).from(s).leftJoin(users, eq(users.id, s.userId))
            .where(and(eq(s.status, status), search ? like(s.name, `%${search}%`) : undefined))
            .orderBy(desc(s.createdMs)).limit(300),
        db.select({ status: s.status, n: sql<number>`count(*)` }).from(s).groupBy(s.status),
    ])
    return {
        stations: rows.map((r: any) => ({
            ...stationDto(r.s),
            status: r.s.status as string,
            accuracyM: r.s.accuracyM as number | null,
            username: (r.username ?? null) as string | null,
            createdMs: r.s.createdMs as number,
        })),
        counts: Object.fromEntries(counts.map((c: any) => [c.status, Number(c.n)])) as Record<string, number>,
    }
})
