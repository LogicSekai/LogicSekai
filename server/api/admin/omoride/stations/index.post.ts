/** POST /api/admin/omoride/stations — admin menambah tempat isi daya; langsung disetujui. */
import { omorideStations } from '~/lib/db/schema'
import { parseStation, stationDto } from '../../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const fields = parseStation(await readBody(event).catch(() => null))
    if (typeof fields === 'string') throw createError({ statusCode: 400, statusMessage: fields })
    const now = Date.now()
    const row = { id: omoNewId(), userId: null, ...fields, accuracyM: null, status: 'approved' as const, createdMs: now, updatedMs: now }
    await getOmoDb(event).insert(omorideStations).values(row)
    setResponseStatus(event, 201)
    return { station: { ...stationDto(row), status: row.status } }
})
