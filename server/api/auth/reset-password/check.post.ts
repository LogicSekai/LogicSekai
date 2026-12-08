import { getDB } from '~/lib/db/connection'
import { isResetTokenUsable } from '~~/server/utils/password-reset'

/** POST /api/auth/reset-password/check  { token } → { valid } (untuk tampilan halaman reset). */
export default defineEventHandler(async (event) => {
    const body = await readBody(event).catch(() => null)
    const db = getDB()
    if (!db) throw createError({ statusCode: 503, statusMessage: 'Database tidak tersedia' })
    return { valid: await isResetTokenUsable(db, body?.token) }
})
