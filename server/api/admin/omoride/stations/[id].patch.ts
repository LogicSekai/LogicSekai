/**
 * PATCH /api/admin/omoride/stations/:id — ubah isian dan/atau status. Body: { status?, ...isian lengkap? }
 * Isian hanya diubah bila `name` disertakan. updated_ms naik agar semua HP menerima perubahannya.
 */
import { eq } from 'drizzle-orm'
import { omorideStations as s } from '~/lib/db/schema'
import { STATION_STATUSES, parseStation } from '../../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const id = getRouterParam(event, 'id') || ''
    const body = await readBody(event).catch(() => null)
    const [row] = await db.select().from(s).where(eq(s.id, id)).limit(1)
    if (!row) throw createError({ statusCode: 404, statusMessage: 'Tempat tidak ditemukan' })

    const status = body?.status === undefined ? row.status : STATION_STATUSES.find((x) => x === body.status && x !== 'pending')
    if (!status) throw createError({ statusCode: 400, statusMessage: 'Invalid status' })
    const fields = body?.name === undefined ? {} : parseStation(body)
    if (typeof fields === 'string') throw createError({ statusCode: 400, statusMessage: fields })

    await db.update(s).set({ ...fields, status, updatedMs: Date.now() }).where(eq(s.id, id))
    return { success: true }
})
