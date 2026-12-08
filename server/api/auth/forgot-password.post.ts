import { getDB } from '~/lib/db/connection'
import { requestPasswordReset } from '~~/server/utils/password-reset'

/**
 * POST /api/auth/forgot-password  { email }
 * Selalu membalas pesan yang sama, terdaftar atau tidak (lihat server/utils/password-reset.ts).
 * Batas: per IP lewat middleware rate-limit (jalur sensitif) + per akun (jeda 60 dtk, 5/jam).
 */
export default defineEventHandler(async (event) => {
    const body = await readBody(event).catch(() => null)
    const db = getDB()
    if (!db) throw createError({ statusCode: 503, statusMessage: 'Database tidak tersedia' })

    await requestPasswordReset(event, db, body?.email)

    return {
        success: true,
        message: 'Jika email tersebut terdaftar, tautan untuk mengatur ulang sandi sudah dikirim. Periksa kotak masuk dan folder spam.',
    }
})
