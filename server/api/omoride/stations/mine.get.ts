/** GET /api/omoride/stations/mine — tempat isi daya yang ditandai akun ini beserta statusnya. */
import { and, desc, eq, ne } from 'drizzle-orm'
import { omorideStations as s } from '~/lib/db/schema'
import { stationDto } from '../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const user = await requireOmoUser(event)
    const rows = await getOmoDb(event).select().from(s)
        .where(and(eq(s.userId, user.id), ne(s.status, 'removed')))
        .orderBy(desc(s.createdMs))
        .limit(500)
    return { stations: rows.map((r: any) => ({ ...stationDto(r), status: r.status })) }
})
