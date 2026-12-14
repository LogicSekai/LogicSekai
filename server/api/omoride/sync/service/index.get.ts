/**
 * GET /api/omoride/sync/service — buku servis akun ini di cadangan cloud: `{ version, book }`
 * (book = dokumen JSON dari aplikasi), atau `{ version: null, book: null }` bila belum ada.
 * Boleh tanpa paket (pemulihan) agar data tidak tersandera.
 */
import { serviceBookKey, sha256Hex } from '../../../../omoride/cloud-sync'
import { cloudBucket, requireCloudUser } from '../../../../omoride/cloud-access'

export default defineEventHandler(async (event) => {
    const { user } = await requireCloudUser(event, false)
    setHeader(event, 'Cache-Control', 'no-store')
    const obj = await cloudBucket(event).get(serviceBookKey(user.id))
    if (!obj) return { version: null, book: null }
    const text = await obj.text()
    return { version: (await sha256Hex(new TextEncoder().encode(text))).slice(0, 16), book: JSON.parse(text) }
})
