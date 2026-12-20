/**
 * GET /api/omoride/stations?since=&after= — POI tempat isi daya OmoRide yang disetujui (publik).
 * Tanpa since: seluruh daftar. Dengan since/after (dari `cursor` sebelumnya): hanya perubahan, termasuk
 * `removed` = id yang harus dihapus dari HP. Ulangi dengan `cursor` baru selama `more` true.
 */
import { and, asc, eq, gt, ne, or } from 'drizzle-orm'
import { omorideStations as s } from '~/lib/db/schema'
import { STATION_PAGE, parseCursor, stationPage } from '../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const c = parseCursor(getQuery(event))
    const rows = await getOmoDb(event).select().from(s)
        .where(c.since > 0
            ? and(ne(s.status, 'pending'), or(gt(s.updatedMs, c.since), and(eq(s.updatedMs, c.since), gt(s.id, c.after))))
            : eq(s.status, 'approved'))
        .orderBy(asc(s.updatedMs), asc(s.id))
        .limit(STATION_PAGE)
    return stationPage(rows, c)
})
