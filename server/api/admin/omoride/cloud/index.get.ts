/**
 * GET /api/admin/omoride/cloud?q= — pemakaian cadangan cloud per pengguna (byte terbanyak dulu, maks. 500):
 * jumlah perjalanan & foto, byte, paket yang berlaku, dan jadwal hapus otomatis (masa simpan 90 hari).
 */
import { inArray, isNull, sql } from 'drizzle-orm'
import { omorideCloudRetention, omorideEntitlements, omorideTripMoments, omorideTrips, users } from '~/lib/db/schema'
import { effectivePlan } from '../../../../omoride/plans'
import { purgeAtMs } from '../../../../omoride/cloud-retention'
import { CLOUD_QUOTA_BYTES } from '../../../../omoride/cloud-sync'
import { cleanSearch, mergeCloudUsage } from '../../../../omoride/admin'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const now = Date.now()
    const search = cleanSearch(getQuery(event).q).toLowerCase()

    const [trips, moments] = await Promise.all([
        db.select({
            userId: omorideTrips.userId,
            n: sql<number>`count(*)`,
            bytes: sql<number>`coalesce(sum(${omorideTrips.pointsBytes}), 0)`,
            lastMs: sql<number>`max(${omorideTrips.updatedMs})`,
        }).from(omorideTrips).where(isNull(omorideTrips.deletedMs)).groupBy(omorideTrips.userId),
        db.select({
            userId: omorideTripMoments.userId,
            n: sql<number>`count(*)`,
            bytes: sql<number>`coalesce(sum(${omorideTripMoments.bytes}), 0)`,
            lastMs: sql<number>`max(${omorideTripMoments.createdMs})`,
        }).from(omorideTripMoments).where(isNull(omorideTripMoments.deletedMs)).groupBy(omorideTripMoments.userId),
    ])
    const usage = mergeCloudUsage(trips, moments).slice(0, 500)
    const ids = usage.map(u => u.userId)
    if (!ids.length) return { quotaBytes: CLOUD_QUOTA_BYTES, users: [] }

    // D1 membatasi jumlah parameter per kueri → potong per 90 id.
    const chunks: string[][] = []
    for (let i = 0; i < ids.length; i += 90) chunks.push(ids.slice(i, i + 90))
    const userRows: any[] = []
    const entRows: any[] = []
    const retRows: any[] = []
    for (const c of chunks) {
        userRows.push(...await db.select({ id: users.id, username: users.username, name: users.name }).from(users).where(inArray(users.id, c)))
        entRows.push(...await db.select().from(omorideEntitlements).where(inArray(omorideEntitlements.userId, c)))
        retRows.push(...await db.select().from(omorideCloudRetention).where(inArray(omorideCloudRetention.userId, c)).catch(() => []))
    }
    const userBy = new Map(userRows.map(u => [u.id, u]))
    const entBy = new Map(entRows.map(e => [e.userId, e]))
    const retBy = new Map(retRows.map(r => [r.userId, r]))

    const list = usage.map((u) => {
        const user = userBy.get(u.userId)
        const ret = retBy.get(u.userId)
        return {
            userId: u.userId,
            username: (user?.username ?? '—') as string,
            name: (user?.name ?? '') as string,
            plan: effectivePlan(entBy.get(u.userId) ?? null, now),
            trips: u.trips,
            moments: u.moments,
            bytes: u.bytes,
            lastMs: u.lastMs,
            lapsedMs: (ret?.lapsedMs ?? null) as number | null,
            purgeAtMs: ret?.lapsedMs != null ? purgeAtMs(Number(ret.lapsedMs)) : null,
        }
    })
    return {
        quotaBytes: CLOUD_QUOTA_BYTES,
        users: search ? list.filter(u => u.username.toLowerCase().includes(search) || u.name.toLowerCase().includes(search)) : list,
    }
})
