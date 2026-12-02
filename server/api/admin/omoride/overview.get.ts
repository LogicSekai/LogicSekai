/**
 * GET /api/admin/omoride/overview — ringkasan OmoRide untuk panel admin: pengguna, pelanggan per
 * paket & sumber, konvoi & laporan aktif, cadangan cloud, dan status sakelar env.
 * Dilindungi middleware require-admin (/api/admin/*).
 */
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import {
    omorideConvoyMembers, omorideConvoys, omorideEntitlements, omoridePayments, omoridePlayPurchases,
    omorideProfiles, omorideReports, omorideTripMoments, omorideTrips,
} from '~/lib/db/schema'
import { flagOn, summarizeEntitlements } from '../../../omoride/admin'

/** Tabel yang belum dimigrasi di lingkungan ini → kosong, jangan gagalkan seluruh ringkasan. */
async function safe<T>(p: PromiseLike<T>, fallback: T): Promise<T> {
    try { return await p } catch (e) { console.warn('[admin/omoride] kueri ringkasan gagal', e); return fallback }
}
const n = (rows: any[]) => Number(rows?.[0]?.n ?? 0)

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const now = Date.now()
    const cfg = useRuntimeConfig(event)
    const count = sql<number>`count(*)`

    const [profiles, ents, convoys, members, reports, publicReports, trips, moments, tripBytes, momentBytes, cloudUsers, play, web] = await Promise.all([
        safe(db.select({ n: count }).from(omorideProfiles), [] as any[]),
        safe(db.select({ plan: omorideEntitlements.plan, status: omorideEntitlements.status, expiresMs: omorideEntitlements.expiresMs, source: omorideEntitlements.source }).from(omorideEntitlements), [] as any[]),
        safe(db.select({ n: count }).from(omorideConvoys).where(eq(omorideConvoys.status, 'active')), [] as any[]),
        safe(db.select({ n: count }).from(omorideConvoyMembers)
            .innerJoin(omorideConvoys, eq(omorideConvoys.id, omorideConvoyMembers.convoyId))
            .where(and(eq(omorideConvoys.status, 'active'), isNull(omorideConvoyMembers.leftMs))), [] as any[]),
        safe(db.select({ n: count }).from(omorideReports).where(gt(omorideReports.expiresMs, now)), [] as any[]),
        safe(db.select({ n: count }).from(omorideReports).where(and(gt(omorideReports.expiresMs, now), eq(omorideReports.isPublic, true))), [] as any[]),
        safe(db.select({ n: count }).from(omorideTrips).where(isNull(omorideTrips.deletedMs)), [] as any[]),
        safe(db.select({ n: count }).from(omorideTripMoments).where(isNull(omorideTripMoments.deletedMs)), [] as any[]),
        safe(db.select({ n: sql<number>`coalesce(sum(${omorideTrips.pointsBytes}), 0)` }).from(omorideTrips).where(isNull(omorideTrips.deletedMs)), [] as any[]),
        safe(db.select({ n: sql<number>`coalesce(sum(${omorideTripMoments.bytes}), 0)` }).from(omorideTripMoments).where(isNull(omorideTripMoments.deletedMs)), [] as any[]),
        safe(db.select({ n: sql<number>`count(*)` }).from(sql`(select ${omorideTrips.userId} from ${omorideTrips} union select ${omorideTripMoments.userId} from ${omorideTripMoments})`), [] as any[]),
        safe(db.select({ state: omoridePlayPurchases.state, n: count }).from(omoridePlayPurchases).groupBy(omoridePlayPurchases.state), [] as any[]),
        safe(db.select({ status: omoridePayments.status, n: count, amount: sql<number>`coalesce(sum(${omoridePayments.amount}), 0)` })
            .from(omoridePayments).groupBy(omoridePayments.status), [] as any[]),
    ])

    return {
        nowMs: now,
        flags: {
            plansEnforced: flagOn(cfg.omoridePlansEnforced),
            paymentsOpen: flagOn(cfg.omoridePaymentsOpen),
        },
        users: n(profiles),
        subscriptions: summarizeEntitlements(ents, now),
        convoys: { active: n(convoys), activeMembers: n(members) },
        reports: { active: n(reports), activePublic: n(publicReports) },
        cloud: { users: n(cloudUsers), trips: n(trips), moments: n(moments), bytes: n(tripBytes) + n(momentBytes) },
        play: Object.fromEntries(play.map((r: any) => [r.state, Number(r.n)])) as Record<string, number>,
        web: Object.fromEntries(web.map((r: any) => [r.status, { count: Number(r.n), amount: Number(r.amount) }])) as Record<string, { count: number; amount: number }>,
    }
})
