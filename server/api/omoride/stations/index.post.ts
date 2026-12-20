/**
 * POST /api/omoride/stations — tandai tempat isi daya (butuh akun). Menunggu persetujuan admin.
 * Body: { id, name, lat, lng, sockets[], fee, hours, note, motorcycle, accuracyM? }
 * `id` dibuat di HP sehingga kirim ulang (mis. setelah sinyal putus) tidak membuat data ganda.
 */
import { and, between, eq, gt, or, sql } from 'drizzle-orm'
import { omorideStations as s } from '~/lib/db/schema'
import { STATION_DAILY_MAX, STATION_SAME_M, parseStation, stationDto } from '../../../omoride/stations'

export default defineEventHandler(async (event) => {
    const user = await requireOmoUser(event)
    const db = getOmoDb(event)
    const body = await readBody(event).catch(() => null)
    const id = String(body?.id ?? '')
    if (!OMO_ID_PATTERN.test(id)) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })
    const fields = parseStation(body)
    if (typeof fields === 'string') throw createError({ statusCode: 400, statusMessage: fields })

    const [existing] = await db.select().from(s).where(eq(s.id, id)).limit(1)
    if (existing) {
        if (existing.userId !== user.id) throw createError({ statusCode: 409, statusMessage: 'Id sudah dipakai' })
        return { station: { ...stationDto(existing), status: existing.status } }
    }

    const now = Date.now()
    const [recent] = await db.select({ n: sql<number>`count(*)` }).from(s)
        .where(and(eq(s.userId, user.id), gt(s.createdMs, now - 24 * 60 * 60_000)))
    if (Number(recent?.n ?? 0) >= STATION_DAILY_MAX) {
        throw createError({ statusCode: 429, statusMessage: 'Terlalu banyak tempat hari ini, coba lagi besok' })
    }

    // Sudah ada di titik yang sama: yang disetujui, atau yang sedang ditunggu dari akun ini.
    const dLat = STATION_SAME_M / 111_320
    const dLng = dLat / Math.max(0.01, Math.cos((fields.lat * Math.PI) / 180))
    const near = await db.select().from(s).where(and(
        between(s.lat, fields.lat - dLat, fields.lat + dLat),
        between(s.lng, fields.lng - dLng, fields.lng + dLng),
        or(eq(s.status, 'approved'), and(eq(s.status, 'pending'), eq(s.userId, user.id))),
    )).limit(20)
    if (near.some((r: any) => omoDistanceMeters(fields.lat, fields.lng, r.lat, r.lng) <= STATION_SAME_M)) {
        throw createError({ statusCode: 409, statusMessage: 'Tempat isi daya di titik ini sudah ada' })
    }

    const accuracy = Number(body.accuracyM)
    const row = {
        id, userId: user.id, ...fields,
        accuracyM: Number.isFinite(accuracy) && accuracy > 0 ? Math.round(accuracy) : null,
        status: 'pending' as const, createdMs: now, updatedMs: now,
    }
    await db.insert(s).values(row)
    setResponseStatus(event, 201)
    return { station: { ...stationDto(row), status: row.status } }
})
