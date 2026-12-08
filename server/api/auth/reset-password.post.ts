import { getDB } from '~/lib/db/connection'
import { clearSessionCookies } from '~~/server/utils/session'
import { resetPasswordWithToken } from '~~/server/utils/password-reset'

/**
 * POST /api/auth/reset-password  { token, password, confirmPassword }
 * Token sekali pakai; setelah berhasil semua sesi user dicabut (termasuk browser ini).
 */
export default defineEventHandler(async (event) => {
    const body = await readBody(event).catch(() => null)
    const db = getDB()
    if (!db) throw createError({ statusCode: 503, statusMessage: 'Database tidak tersedia' })

    await resetPasswordWithToken(db, body?.token, body?.password, body?.confirmPassword)
    clearSessionCookies(event)

    return { success: true, message: 'Sandi berhasil diubah. Silakan masuk dengan sandi baru.' }
})
