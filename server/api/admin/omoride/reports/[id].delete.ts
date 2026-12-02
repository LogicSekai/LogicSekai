/**
 * DELETE /api/admin/omoride/reports/:id — hapus laporan jalan (beserta suaranya). Langsung hilang dari
 * peta publik; rider di dalam konvoi yang sudah menerimanya lewat WebSocket bisa masih melihatnya di
 * aplikasi sampai kedaluwarsa.
 */
import { eq } from 'drizzle-orm'
import { omorideReportVotes, omorideReports } from '~/lib/db/schema'
import { OMO_ID_PATTERN } from '../../../../utils/omoride'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const id = getRouterParam(event, 'id') || ''
    if (!OMO_ID_PATTERN.test(id)) throw createError({ statusCode: 404, statusMessage: 'Laporan tidak ditemukan' })
    const [row] = await db.select({ id: omorideReports.id }).from(omorideReports).where(eq(omorideReports.id, id)).limit(1)
    if (!row) throw createError({ statusCode: 404, statusMessage: 'Laporan tidak ditemukan' })
    await db.delete(omorideReportVotes).where(eq(omorideReportVotes.reportId, id))
    await db.delete(omorideReports).where(eq(omorideReports.id, id))
    return { success: true }
})
