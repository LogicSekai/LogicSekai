/** GET /api/admin/omoride/stations?status=&q=&page= — POI tempat isi daya, 50 per halaman dari yang terbaru, plus jumlah per status. */
import { and, desc, eq, like, sql } from 'drizzle-orm'
import { omorideStations as s, users } from '~/lib/db/schema'
import { cleanSearch, pageOf } from '../../../../omoride/admin'
import { STATION_STATUSES, stationDto } from '../../../../omoride/stations'

const PAGE_SIZE = 50

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const q = getQuery(event)
    const status = STATION_STATUSES.find((x) => x === q.status) ?? 'pending'
    const search = cleanSearch(q.q)
    const where = and(eq(s.status, status), search ? like(s.name, `%${search}%`) : undefined)
    const [found, counts] = await Promise.all([
        db.select({ n: sql<number>`count(*)` }).from(s).where(where),
        db.select({ status: s.status, n: sql<number>`count(*)` }).from(s).groupBy(s.status),
    ])
    const total = Number(found[0]?.n ?? 0)
    const { page, pages, offset } = pageOf(q.page, total, PAGE_SIZE)
    // id sebagai penentu akhir: tempat dengan waktu sama tidak berpindah atau terulang antarhalaman.
    const rows = await db.select({ s, username: users.username }).from(s).leftJoin(users, eq(users.id, s.userId))
        .where(where).orderBy(desc(s.createdMs), desc(s.id)).limit(PAGE_SIZE).offset(offset)
    return {
        page, pages, total, pageSize: PAGE_SIZE,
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
