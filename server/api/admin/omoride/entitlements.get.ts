/**
 * GET /api/admin/omoride/entitlements?q=&filter=active|inactive — daftar hak langganan OmoRide
 * (terbaru dulu, maks. 500). Dilindungi middleware require-admin (/api/admin/*).
 */
import { desc, eq, like, or } from 'drizzle-orm'
import { omorideEntitlements, users } from '~/lib/db/schema'
import { effectivePlan, plansEnforced } from '../../../omoride/plans'
import { cleanSearch, entitlementState } from '../../../omoride/admin'

export default defineEventHandler(async (event) => {
    const db = getOmoDb(event)
    const now = Date.now()
    const q = getQuery(event)
    const search = cleanSearch(q.q)
    const filter = String(q.filter ?? '')
    const rows = await db.select({ e: omorideEntitlements, username: users.username, name: users.name })
        .from(omorideEntitlements)
        .innerJoin(users, eq(users.id, omorideEntitlements.userId))
        .where(search ? or(like(users.username, `%${search}%`), like(users.name, `%${search}%`)) : undefined)
        .orderBy(desc(omorideEntitlements.updatedMs))
        .limit(500)
    const list: Array<{ effectivePlan: string } & Record<string, unknown>> = rows.map((r: any) => ({
        username: r.username as string,
        name: r.name as string,
        plan: r.e.plan as string,
        effectivePlan: effectivePlan(r.e, now),
        state: entitlementState(r.e, now),
        source: r.e.source as string,
        status: r.e.status as string,
        expiresMs: r.e.expiresMs as number | null,
        autoRenew: !!r.e.autoRenew,
        note: r.e.note as string | null,
        createdMs: r.e.createdMs as number,
        updatedMs: r.e.updatedMs as number,
        /** Admin hanya boleh mengubah hak dari admin atau yang sudah dicabut (aturan POST). */
        editable: r.e.source === 'admin' || r.e.status === 'revoked',
    }))
    return {
        enforced: plansEnforced(useRuntimeConfig(event).omoridePlansEnforced),
        entitlements: filter === 'active' ? list.filter(e => e.effectivePlan !== 'free')
            : filter === 'inactive' ? list.filter(e => e.effectivePlan === 'free')
                : list,
    }
})
