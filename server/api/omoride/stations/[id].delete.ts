/** DELETE /api/omoride/stations/:id — penanda menghapus tempatnya sendiri (hilang juga dari HP lain). */
import { and, eq } from 'drizzle-orm'
import { omorideStations as s } from '~/lib/db/schema'

export default defineEventHandler(async (event) => {
    const user = await requireOmoUser(event)
    const db = getOmoDb(event)
    const id = getRouterParam(event, 'id') || ''
    const mine = and(eq(s.id, id), eq(s.userId, user.id))
    const [row] = await db.select({ status: s.status }).from(s).where(mine).limit(1)
    // Sudah tidak ada: anggap berhasil agar HP yang mengulang tidak tersangkut.
    if (!row) return { success: true }
    await db.update(s).set({ status: 'removed', updatedMs: Date.now() }).where(mine)
    return { success: true }
})
