<script setup lang="ts">
import { Users, Crown, Route, Flag, Cloud, CheckCircle2, XCircle } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — Ringkasan — Logic Sekai' })

interface Overview {
  nowMs: number
  flags: { plansEnforced: boolean; paymentsOpen: boolean }
  users: number
  subscriptions: {
    active: number
    inactive: number
    byPlan: { plus: number; klub: number }
    bySource: Record<string, number>
  }
  convoys: { active: number; activeMembers: number }
  reports: { active: number; activePublic: number }
  cloud: { users: number; trips: number; moments: number; bytes: number }
  play: Record<string, number>
  web: Record<string, { count: number; amount: number }>
}

const { data, pending, refresh, error } = await useFetch<Overview>('/api/admin/omoride/overview')

const cards = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    { icon: Users, label: 'Pengguna OmoRide', value: d.users, hint: 'akun yang pernah membuka profil OmoRide', to: null },
    { icon: Crown, label: 'Pelanggan aktif', value: d.subscriptions.active, hint: `Plus ${d.subscriptions.byPlan.plus} · Klub ${d.subscriptions.byPlan.klub}`, to: '/admin/omoride/langganan' },
    { icon: Route, label: 'Konvoi aktif', value: d.convoys.active, hint: `${d.convoys.activeMembers} anggota sedang bergabung`, to: '/admin/omoride/konvoi' },
    { icon: Flag, label: 'Laporan jalan aktif', value: d.reports.active, hint: `${d.reports.activePublic} publik`, to: '/admin/omoride/konvoi' },
    { icon: Cloud, label: 'Cadangan cloud', value: omoFmtBytes(d.cloud.bytes), hint: `${d.cloud.users} akun · ${d.cloud.trips} perjalanan · ${d.cloud.moments} foto`, to: '/admin/omoride/cloud' },
  ]
})

const sources = computed(() => Object.entries(data.value?.subscriptions.bySource ?? {}).filter(([k, v]) => k !== 'lainnya' || v > 0))
const webPaid = computed(() => {
  const w = data.value?.web ?? {}
  return Object.entries(w).filter(([s]) => ['paid', 'settlement', 'success', 'capture'].includes(s))
    .reduce((acc, [, v]) => ({ count: acc.count + v.count, amount: acc.amount + v.amount }), { count: 0, amount: 0 })
})
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="Ringkasan" subtitle="Gambaran pengguna, langganan, konvoi, laporan jalan, dan cadangan cloud OmoRide." :pending="pending" @refresh="refresh()" />

    <p v-if="error" class="text-sm text-red-500 font-mono">{{ omoErr(error, 'Gagal memuat ringkasan') }}</p>

    <!-- Kartu ringkasan -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-gray-100 dark:bg-white/6 border border-gray-100 dark:border-white/6">
      <template v-if="pending && !data">
        <div v-for="i in 5" :key="i" class="bg-white dark:bg-[#030308] p-4"><div class="h-14 bg-gray-100 dark:bg-white/6 animate-pulse" /></div>
      </template>
      <component
        :is="c.to ? resolveComponent('NuxtLink') : 'div'"
        v-for="c in cards"
        v-else
        :key="c.label"
        :to="c.to || undefined"
        class="bg-white dark:bg-[#030308] p-4 transition-colors"
        :class="c.to ? 'hover:bg-gray-50 dark:hover:bg-white/2 cursor-pointer' : ''"
      >
        <component :is="c.icon" class="w-4 h-4 mb-2 text-indigo-500 opacity-70" />
        <p class="text-xl font-black text-gray-900 dark:text-white">{{ c.value }}</p>
        <p class="font-mono text-[10px] tracking-[0.12em] uppercase text-gray-400 mt-0.5">{{ c.label }}</p>
        <p class="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{{ c.hint }}</p>
      </component>
    </div>

    <div v-if="data" class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <!-- Per sumber -->
      <div class="border border-gray-100 dark:border-white/6 p-4 space-y-3">
        <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Pelanggan aktif per sumber</p>
        <div v-for="[src, count] in sources" :key="src" class="flex items-center justify-between text-sm">
          <span class="text-gray-700 dark:text-gray-300">{{ OMO_SOURCE_LABEL[src] ?? src }}</span>
          <span class="font-black text-gray-900 dark:text-white">{{ count }}</span>
        </div>
        <div class="flex items-center justify-between text-sm pt-2 border-t border-gray-100 dark:border-white/6">
          <span class="text-gray-500">Hak tidak berlaku (kedaluwarsa/dicabut)</span>
          <span class="font-mono text-gray-500">{{ data.subscriptions.inactive }}</span>
        </div>
      </div>

      <!-- Pembayaran -->
      <div class="border border-gray-100 dark:border-white/6 p-4 space-y-3">
        <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Pembelian</p>
        <div class="text-sm space-y-1">
          <p class="text-gray-500 text-xs uppercase font-mono tracking-widest">Google Play (per state)</p>
          <p v-if="!Object.keys(data.play).length" class="text-gray-400">Belum ada</p>
          <div v-for="(count, state) in data.play" :key="state" class="flex justify-between">
            <span class="text-gray-700 dark:text-gray-300 font-mono text-xs">{{ state }}</span>
            <span class="font-black text-gray-900 dark:text-white">{{ count }}</span>
          </div>
        </div>
        <div class="text-sm space-y-1 pt-2 border-t border-gray-100 dark:border-white/6">
          <p class="text-gray-500 text-xs uppercase font-mono tracking-widest">Web / Midtrans (per status)</p>
          <p v-if="!Object.keys(data.web).length" class="text-gray-400">Belum ada</p>
          <div v-for="(v, status) in data.web" :key="status" class="flex justify-between">
            <span class="text-gray-700 dark:text-gray-300 font-mono text-xs">{{ status }}</span>
            <span class="text-gray-900 dark:text-white"><b>{{ v.count }}</b> · {{ omoFmtIDR(v.amount) }}</span>
          </div>
          <p v-if="webPaid.count" class="text-xs text-emerald-500 pt-1">Lunas: {{ webPaid.count }} · {{ omoFmtIDR(webPaid.amount) }}</p>
        </div>
      </div>

      <!-- Setelan / flag -->
      <div class="border border-gray-100 dark:border-white/6 p-4 space-y-3">
        <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Setelan (env, baca saja)</p>
        <div v-for="f in [
          { key: 'NUXT_OMORIDE_PLANS_ENFORCED', on: data.flags.plansEnforced, onText: 'Batas paket diberlakukan', offText: 'Belum diberlakukan — semua pengguna memakai batas lama (legacy)' },
          { key: 'NUXT_OMORIDE_PAYMENTS_OPEN', on: data.flags.paymentsOpen, onText: 'Pembayaran web dibuka untuk umum', offText: 'Ditutup — hanya superadmin (uji sandbox)' },
        ]" :key="f.key" class="space-y-1">
          <div class="flex items-center gap-2">
            <component :is="f.on ? CheckCircle2 : XCircle" class="w-4 h-4" :class="f.on ? 'text-emerald-500' : 'text-gray-400'" />
            <code class="font-mono text-[11px] text-gray-900 dark:text-white">{{ f.key }}</code>
            <span class="ml-auto font-mono text-[10px] uppercase tracking-widest" :class="f.on ? 'text-emerald-500' : 'text-gray-400'">{{ f.on ? 'ON' : 'OFF' }}</span>
          </div>
          <p class="text-xs text-gray-500 dark:text-gray-400 pl-6">{{ f.on ? f.onText : f.offText }}</p>
        </div>
        <p class="text-[11px] text-gray-400 pt-2 border-t border-gray-100 dark:border-white/6">
          Ubah di Cloudflare Dashboard → Pages → logicsekai → Settings → Variables and Secrets (nilai <code>1</code> = ON), lalu deploy ulang.
        </p>
      </div>
    </div>
  </div>
</template>
