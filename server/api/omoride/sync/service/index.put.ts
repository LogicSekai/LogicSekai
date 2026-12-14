/**
 * PUT /api/omoride/sync/service — simpan buku servis (dokumen JSON ≤ 256 KB). Foto nota yang dirujuk
 * harus sudah diunggah; foto yang tidak dirujuk lagi dihapus dari R2. Mengembalikan versi baru.
 */
import { prefixBytes, serviceBookKey, servicePhotoKey, servicePhotosPrefix, sha256Hex, validateServiceBook } from '../../../../omoride/cloud-sync'
import { assertQuota, cloudBucket, requireCloudUser } from '../../../../omoride/cloud-access'

export default defineEventHandler(async (event) => {
    const { user, db } = await requireCloudUser(event, true)
    const raw = await readRawBody(event, 'utf8')
    const text = typeof raw === 'string' ? raw : ''
    const checked = validateServiceBook(text)
    if (typeof checked === 'string') throw createError({ statusCode: 400, statusMessage: checked })

    const bucket = cloudBucket(event)
    const stored = await prefixBytes(bucket, servicePhotosPrefix(user.id))
    const missing = checked.photos.filter((id) => !stored.keys.includes(servicePhotoKey(user.id, id)))
    if (missing.length) throw createError({ statusCode: 409, statusMessage: 'Foto nota belum diunggah' })

    const old = await bucket.head(serviceBookKey(user.id))
    const bytes = new TextEncoder().encode(text)
    await assertQuota(db, user.id, Math.max(0, bytes.length - (old?.size ?? 0)), bucket)
    await bucket.put(serviceBookKey(user.id), bytes, { httpMetadata: { contentType: 'application/json' } })

    const keep = new Set(checked.photos.map((id) => servicePhotoKey(user.id, id)))
    const unused = stored.keys.filter((k) => !keep.has(k))
    if (unused.length) await bucket.delete(unused)
    return { success: true, version: (await sha256Hex(bytes)).slice(0, 16) }
})
