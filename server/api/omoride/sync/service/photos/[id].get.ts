/** GET /api/omoride/sync/service/photos/:id — unduh foto nota servis milik akun ini (pemulihan). */
import { MOMENT_ID, servicePhotoKey } from '../../../../../omoride/cloud-sync'
import { cloudBucket, requireCloudUser } from '../../../../../omoride/cloud-access'

export default defineEventHandler(async (event) => {
    const { user } = await requireCloudUser(event, false)
    const id = getRouterParam(event, 'id') ?? ''
    if (!MOMENT_ID.test(id)) throw createError({ statusCode: 400, statusMessage: 'Foto tidak valid' })
    const obj = await cloudBucket(event).get(servicePhotoKey(user.id, id))
    if (!obj) throw createError({ statusCode: 404, statusMessage: 'Foto tidak ada di cloud' })
    setHeader(event, 'Content-Type', 'image/jpeg')
    setHeader(event, 'Cache-Control', 'private, no-store')
    return new Uint8Array(await obj.arrayBuffer())
})
