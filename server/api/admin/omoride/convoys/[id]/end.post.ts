/**
 * POST /api/admin/omoride/convoys/:id/end — admin mengakhiri konvoi (mis. tertinggal aktif / disalahgunakan).
 * Sama dengan leader mengakhiri: D1 ditandai 'ended', lalu room Durable Object diberi tahu
 * (semua anggota menerima `ended`, WebSocket ditutup).
 */
import { eq } from 'drizzle-orm'
import { omorideConvoys } from '~/lib/db/schema'
import { OMO_ID_PATTERN, callConvoyRoom } from '../../../../../utils/omoride'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const id = getRouterParam(event, 'id') || ''
    if (!OMO_ID_PATTERN.test(id)) throw createError({ statusCode: 404, statusMessage: 'Konvoi tidak ditemukan' })
    const [convoy] = await db.select().from(omorideConvoys).where(eq(omorideConvoys.id, id)).limit(1)
    if (!convoy) throw createError({ statusCode: 404, statusMessage: 'Konvoi tidak ditemukan' })
    if (convoy.status === 'ended') return { success: true, alreadyEnded: true, roomNotified: false }
    await db.update(omorideConvoys).set({ status: 'ended', endedMs: Date.now() }).where(eq(omorideConvoys.id, id))
    // null bila binding CONVOY_ROOM tidak ada (mis. `nuxt dev`): D1 tetap diakhiri.
    const room = await callConvoyRoom(event, id, '/end', {})
    return { success: true, alreadyEnded: false, roomNotified: room != null }
})
