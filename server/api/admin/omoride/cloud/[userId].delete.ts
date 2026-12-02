/**
 * DELETE /api/admin/omoride/cloud/:userId — hapus permanen semua cadangan cloud satu akun
 * (jejak GPS & foto di R2, lalu barisnya di D1). Data lain (akun, langganan, konvoi) tidak disentuh.
 * Data di HP pengguna tidak ikut terhapus.
 */
import { eq } from 'drizzle-orm'
import { omorideCloudRetention, omorideTripMoments, omorideTrips, users } from '~/lib/db/schema'
import { deleteAllCloudFiles } from '../../../../omoride/cloud-sync'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const userId = getRouterParam(event, 'userId') || ''
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(userId)) throw createError({ statusCode: 404, statusMessage: 'Pengguna tidak ditemukan' })
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1)
    if (!user) throw createError({ statusCode: 404, statusMessage: 'Pengguna tidak ditemukan' })

    // Berkas R2 dulu: bila gagal, baris D1 tetap ada sehingga bisa dicoba lagi.
    const bucket = event.context.cloudflare?.env?.BUCKET
    const files = bucket ? await deleteAllCloudFiles(bucket, userId) : 0
    await db.delete(omorideTripMoments).where(eq(omorideTripMoments.userId, userId))
    await db.delete(omorideTrips).where(eq(omorideTrips.userId, userId))
    await db.delete(omorideCloudRetention).where(eq(omorideCloudRetention.userId, userId)).catch(() => undefined)
    return { success: true, files, bucketAvailable: !!bucket }
})
