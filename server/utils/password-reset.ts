/**
 * Lupa sandi: buat & kirim tautan reset, lalu tukar token dengan sandi baru.
 * Logika murni (token, kedaluwarsa, batas kirim, validasi sandi) ada di
 * app/lib/password-reset.ts.
 *
 * Prinsip:
 *  - Permintaan tautan SELALU dibalas sama (terdaftar atau tidak) — tidak membocorkan akun.
 *    Email dikirim di latar (waitUntil) agar waktu respons tidak ikut membocorkan.
 *  - Token sekali pakai: dihapus secara atomik (DELETE … RETURNING) sebelum sandi diganti.
 *  - Setelah reset, semua sesi aktif user dicabut.
 */
import type { H3Event } from 'h3'
import bcrypt from 'bcryptjs'
import { eq, sql } from 'drizzle-orm'
import { passwordResetTokens, users } from '~/lib/db/schema'
import {
    buildResetUrl,
    decideResetSend,
    generateResetToken,
    hashResetToken,
    isResetTokenExpired,
    isValidResetTokenFormat,
    normalizeEmail,
    resetTokenExpiry,
    RESET_TOKEN_TTL_MS,
    validateNewPassword,
} from '~/lib/password-reset'
import { revokeUserSessions } from './session'
import { SITE_URL } from './seo'

const BCRYPT_ROUNDS = 12
const TTL_MINUTES = Math.round(RESET_TOKEN_TTL_MS / 60_000)

/** Origin tautan di email. Produksi: domain resmi (Host header tidak dipercaya). */
function resetOrigin(event: H3Event): string {
    if (process.env.NODE_ENV === 'production') return SITE_URL
    return getRequestURL(event).origin
}

function runInBackground(event: H3Event, task: Promise<unknown>) {
    const safe = task.catch((e) => console.error('[password-reset] gagal mengirim email:', e?.statusMessage || e?.message || e))
    const ctx: any = (event as any).context?.cloudflare?.context
    if (ctx?.waitUntil) ctx.waitUntil(safe)
}

/**
 * Minta tautan reset. Tidak pernah melempar karena status akun — pemanggil
 * selalu membalas pesan yang sama.
 */
export async function requestPasswordReset(event: H3Event, db: any, rawEmail: unknown): Promise<void> {
    const email = normalizeEmail(rawEmail)
    if (!email) throw createError({ statusCode: 400, statusMessage: 'Email tidak valid' })

    const [user] = await db
        .select({ id: users.id, email: users.email, name: users.name, suspended: users.suspended, deleted: users.deleted })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(1)
    if (!user || user.suspended || user.deleted) return

    const now = Date.now()
    const [prev] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id)).limit(1)
    const decision = decideResetSend(prev, now)
    if (!decision.allowed) return // diam-diam: 429 di sini akan membocorkan bahwa akun ada

    const token = generateResetToken()
    const values = {
        userId: user.id,
        tokenHash: await hashResetToken(token),
        expiresMs: resetTokenExpiry(now),
        lastSentMs: now,
        windowStartMs: decision.windowStartMs,
        sentInWindow: decision.sentInWindow,
    }
    await db.insert(passwordResetTokens).values(values)
        .onConflictDoUpdate({ target: passwordResetTokens.userId, set: values })

    const url = buildResetUrl(resetOrigin(event), token)

    if (!emailConfigured()) {
        if (process.env.NODE_ENV !== 'production') {
            // Dev lokal tanpa Resend: tampilkan tautan di konsol server agar bisa diuji
            console.info(`[password-reset] (dev, email belum dikonfigurasi) tautan reset untuk ${user.email}: ${url}`)
        } else {
            console.error('[password-reset] NUXT_RESEND_API_KEY belum diset — email reset tidak terkirim')
        }
        return
    }

    runInBackground(event, sendEmail(resetEmail(user.email, user.name, url)))
}

/** Periksa apakah token masih berlaku (untuk tampilan halaman reset). */
export async function isResetTokenUsable(db: any, token: unknown): Promise<boolean> {
    if (!isValidResetTokenFormat(token)) return false
    const [row] = await db
        .select({ expiresMs: passwordResetTokens.expiresMs })
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.tokenHash, await hashResetToken(token)))
        .limit(1)
    return !!row && !isResetTokenExpired(row.expiresMs, Date.now())
}

const INVALID_LINK = 'Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.'

/** Tukar token dengan sandi baru; cabut semua sesi user. */
export async function resetPasswordWithToken(db: any, token: unknown, password: unknown, confirm?: unknown): Promise<void> {
    const pwError = validateNewPassword(password, confirm)
    if (pwError) throw createError({ statusCode: 400, statusMessage: pwError })
    if (!isValidResetTokenFormat(token)) throw createError({ statusCode: 410, statusMessage: INVALID_LINK })

    const tokenHash = await hashResetToken(token)
    // Konsumsi atomik: hanya satu permintaan yang mendapat baris ini
    const [row] = await db.delete(passwordResetTokens)
        .where(eq(passwordResetTokens.tokenHash, tokenHash))
        .returning({ userId: passwordResetTokens.userId, expiresMs: passwordResetTokens.expiresMs })
    if (!row || isResetTokenExpired(row.expiresMs, Date.now())) {
        throw createError({ statusCode: 410, statusMessage: INVALID_LINK })
    }

    const [user] = await db
        .select({ id: users.id, suspended: users.suspended, deleted: users.deleted })
        .from(users).where(eq(users.id, row.userId)).limit(1)
    if (!user || user.suspended || user.deleted) {
        throw createError({ statusCode: 410, statusMessage: INVALID_LINK })
    }

    const hashed = await bcrypt.hash(password as string, BCRYPT_ROUNDS)
    await db.update(users).set({ password: hashed, updated: new Date() }).where(eq(users.id, user.id))
    await revokeUserSessions(db, user.id)
}

function resetEmail(to: string, rawName: string | null, url: string) {
    const name = rawName || 'Pengguna'
    return {
        to,
        subject: 'Atur ulang sandi akun Logic Sekai',
        text: `Halo ${name},\n\nKami menerima permintaan untuk mengatur ulang sandi akun Logic Sekai kamu. Buka tautan berikut untuk membuat sandi baru:\n\n${url}\n\nTautan berlaku ${TTL_MINUTES} menit dan hanya bisa dipakai sekali. Setelah sandi diganti, kamu akan keluar dari semua perangkat.\n\nAbaikan email ini bila kamu tidak memintanya — sandi kamu tidak berubah.\n\n— Logic Sekai`,
        html: `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111827">
  <p style="margin:0 0 16px">Halo ${escapeHtml(name)},</p>
  <p style="margin:0 0 20px">Kami menerima permintaan untuk mengatur ulang sandi akun Logic Sekai kamu.</p>
  <p style="margin:0 0 20px"><a href="${url}" style="display:inline-block;background:#EC6436;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px">Atur ulang sandi</a></p>
  <p style="margin:0 0 8px;color:#6B7280;font-size:13px">Tautan berlaku ${TTL_MINUTES} menit dan hanya bisa dipakai sekali. Setelah sandi diganti, kamu akan keluar dari semua perangkat.</p>
  <p style="margin:0 0 8px;color:#6B7280;font-size:13px">Bila tombol tidak berfungsi, salin tautan ini:<br><span style="word-break:break-all">${url}</span></p>
  <p style="margin:0;color:#6B7280;font-size:13px">Abaikan email ini bila kamu tidak memintanya — sandi kamu tidak berubah.</p>
  <p style="margin:24px 0 0;color:#9CA3AF;font-size:12px">Logic Sekai</p>
</div>`,
    }
}

function escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}
