<script setup lang="ts">
import { Search, CreditCard, CheckCircle2, Clock } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — Pembelian — Logic Sekai' })

interface PlayRow {
  token: string; linkedToken: string | null; username: string; name: string; productId: string
  state: string; expiresMs: number | null; acknowledged: boolean; createdMs: number; updatedMs: number
}
interface WebRow {
  orderId: string; username: string; name: string; plan: string; period: string; amount: number
  status: string; paymentType: string | null; createdMs: number; paidMs: number | null
}

const tab = ref<'play' | 'web'>('play')
const search = ref('')
const debounced = ref('')
let t: ReturnType<typeof setTimeout>
watch(search, (v) => { clearTimeout(t); t = setTimeout(() => { debounced.value = v.trim() }, 350) })
const query = computed(() => ({ q: debounced.value || undefined }))

const play = await useFetch<{ purchases: PlayRow[] }>('/api/admin/omoride/play-purchases', { query })
const web = await useFetch<{ payments: WebRow[] }>('/api/admin/omoride/web-payments', { query })

const pending = computed(() => play.pending.value || web.pending.value)
function refreshAll() { play.refresh(); web.refresh() }
const PERIOD: Record<string, string> = { month: 'Bulanan', year: 'Tahunan' }
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="Pembelian" subtitle="Langganan lewat Google Play Billing dan pembayaran web (Midtrans)." :pending="pending" @refresh="refreshAll" />

    <div class="flex flex-wrap items-center gap-3">
      <div class="flex gap-1.5">
        <button v-for="x in [{ k: 'play', l: `Google Play (${play.data.value?.purchases.length ?? 0})` }, { k: 'web', l: `Web / Midtrans (${web.data.value?.payments.length ?? 0})` }]" :key="x.k"
          @click="tab = x.k as any"
          :class="['px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors border',
            tab === x.k ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-500']">
          {{ x.l }}
        </button>
      </div>
      <div class="relative flex-1 min-w-60 max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input v-model="search" type="text" :placeholder="tab === 'play' ? 'Cari username atau produk...' : 'Cari username atau order ID...'"
          class="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400" />
      </div>
    </div>

    <!-- Google Play -->
    <div v-if="tab === 'play'" class="border border-gray-100 dark:border-white/6 overflow-x-auto">
      <p v-if="play.error.value" class="p-4 text-sm text-red-500 font-mono">{{ omoErr(play.error.value, 'Gagal memuat pembelian Play') }}</p>
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
            <th v-for="h in ['Pengguna', 'Produk', 'State', 'Kedaluwarsa', 'Acknowledged', 'Token', 'Diperbarui']" :key="h"
              class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!play.data.value?.purchases.length">
            <td colspan="7" class="px-4 py-16 text-center">
              <CreditCard class="w-10 h-10 mx-auto mb-3 opacity-20 text-gray-400" />
              <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Belum ada pembelian Google Play</p>
            </td>
          </tr>
          <tr v-for="p in play.data.value?.purchases" v-else :key="p.token + p.updatedMs" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
            <td class="px-4 py-3">
              <div class="font-semibold text-gray-900 dark:text-white">{{ p.name }}</div>
              <div class="font-mono text-[10px] text-gray-400">@{{ p.username }}</div>
            </td>
            <td class="px-4 py-3 font-mono text-[11px] text-gray-700 dark:text-gray-300">{{ p.productId }}</td>
            <td class="px-4 py-3"><span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoStateCls(p.state)]">{{ p.state }}</span></td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div class="font-mono text-[11px] text-gray-700 dark:text-gray-300">{{ omoFmtDate(p.expiresMs) }}</div>
              <div v-if="p.expiresMs" class="font-mono text-[9px] text-gray-400">{{ omoRelative(p.expiresMs) }}</div>
            </td>
            <td class="px-4 py-3">
              <span v-if="p.acknowledged" class="inline-flex items-center gap-1 text-emerald-500 font-mono text-[10px] uppercase"><CheckCircle2 class="w-3.5 h-3.5" /> Ya</span>
              <span v-else class="inline-flex items-center gap-1 text-yellow-500 font-mono text-[10px] uppercase" title="Belum di-acknowledge: Google mengembalikan dana otomatis setelah 3 hari"><Clock class="w-3.5 h-3.5" /> Belum</span>
            </td>
            <td class="px-4 py-3 font-mono text-[10px] text-gray-400 whitespace-nowrap">
              {{ p.token }}
              <div v-if="p.linkedToken" class="text-[9px]">← {{ p.linkedToken }}</div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(p.updatedMs) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Web / Midtrans -->
    <div v-else class="border border-gray-100 dark:border-white/6 overflow-x-auto">
      <p v-if="web.error.value" class="p-4 text-sm text-red-500 font-mono">{{ omoErr(web.error.value, 'Gagal memuat pembayaran web') }}</p>
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
            <th v-for="h in ['Pengguna', 'Paket', 'Jumlah', 'Status', 'Metode', 'Dibuat', 'Dibayar', 'Order ID']" :key="h"
              class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!web.data.value?.payments.length">
            <td colspan="8" class="px-4 py-16 text-center">
              <CreditCard class="w-10 h-10 mx-auto mb-3 opacity-20 text-gray-400" />
              <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Belum ada pembayaran web</p>
            </td>
          </tr>
          <tr v-for="p in web.data.value?.payments" v-else :key="p.orderId" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
            <td class="px-4 py-3">
              <div class="font-semibold text-gray-900 dark:text-white">{{ p.name }}</div>
              <div class="font-mono text-[10px] text-gray-400">@{{ p.username }}</div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              <span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoPlanCls(p.plan)]">{{ OMO_PLAN_LABEL[p.plan] ?? p.plan }}</span>
              <span class="ml-1 text-xs text-gray-500">{{ PERIOD[p.period] ?? p.period }}</span>
            </td>
            <td class="px-4 py-3 whitespace-nowrap font-black text-gray-900 dark:text-white">{{ omoFmtIDR(p.amount) }}</td>
            <td class="px-4 py-3"><span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoStateCls(p.status)]">{{ p.status }}</span></td>
            <td class="px-4 py-3 font-mono text-[11px] text-gray-500">{{ p.paymentType || '—' }}</td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(p.createdMs) }}</td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(p.paidMs) }}</td>
            <td class="px-4 py-3 font-mono text-[10px] text-gray-400">{{ p.orderId }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="text-[11px] text-gray-400">Maks. 300 baris terbaru per jenis. Token pembelian Google Play hanya ditampilkan terpotong.</p>
  </div>
</template>
