/**
 * PUT /api/omoride/sync/service/photos/:id — unggah satu foto nota servis (JPEG ≤ 8 MB). :id wajib
 * SHA-256 isi foto (diverifikasi), jadi foto yang sama tidak tersimpan dua kali.
 */
import { isJpeg, MAX_MOMENT_BYTES, MOMENT_ID, servicePhotoKey, sha256Hex } from '../../../../../omoride/cloud-sync'
import { assertQuota, cloudBucket, requireCloudUser } from '../../../../../omoride/cloud-access'

export default defineEventHandler(async (event) => {
    const { user, db } = await requireCloudUser(event, true)
    const id = getRouterParam(event, 'id') ?? ''
    if (!MOMENT_ID.test(id)) throw createError({ statusCode: 400, statusMessage: 'Foto tidak valid' })
    const raw = await readRawBody(event, false)
    const bytes = raw ? new Uint8Array(raw as any) : new Uint8Array()
    if (!bytes.length || bytes.length > MAX_MOMENT_BYTES) throw createError({ statusCode: 413, statusMessage: 'Ukuran foto tidak valid (maks. 8 MB)' })
    if (!isJpeg(bytes)) throw createError({ statusCode: 415, statusMessage: 'Foto harus JPEG' })
    if ((await sha256Hex(bytes)) !== id) throw createError({ statusCode: 400, statusMessage: 'Isi foto tidak cocok' })

    const bucket = cloudBucket(event)
    const key = servicePhotoKey(user.id, id)
    if (await bucket.head(key)) return { success: true, id }
    await assertQuota(db, user.id, bytes.length, bucket)
    await bucket.put(key, bytes, { httpMetadata: { contentType: 'image/jpeg' } })
    return { success: true, id }
})
