<script setup lang="ts">
import { Search, Cloud, Trash2 } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — Cadangan Cloud — Logic Sekai' })

interface Row {
  userId: string; username: string; name: string; plan: string; trips: number; moments: number
  bytes: number; lastMs: number | null; lapsedMs: number | null; purgeAtMs: number | null
}

const search = ref('')
const debounced = ref('')
let t: ReturnType<typeof setTimeout>
watch(search, (v) => { clearTimeout(t); t = setTimeout(() => { debounced.value = v.trim() }, 350) })

const { data, pending, refresh, error } = await useFetch<{ quotaBytes: number; users: Row[] }>('/api/admin/omoride/cloud', {
  query: computed(() => ({ q: debounced.value || undefined })),
})
const rows = computed(() => data.value?.users ?? [])
const total = computed(() => rows.value.reduce((s, r) => s + r.bytes, 0))
const pct = (b: number) => Math.min(100, (b / (data.value?.quotaBytes || 1)) * 100)

const flash = ref('')
const busy = ref('')
async function purge(r: Row) {
  const ok = confirm(`Hapus PERMANEN semua cadangan cloud @${r.username}?\n\n${r.trips} perjalanan dan ${r.moments} foto (${omoFmtBytes(r.bytes)}) di server akan dihapus dan tidak bisa dipulihkan. Data di HP pengguna tidak terhapus.`)
  if (!ok) return
  busy.value = r.userId
  try {
    const res = await $fetch<{ files: number; bucketAvailable: boolean }>(`/api/admin/omoride/cloud/${r.userId}`, { method: 'DELETE' })
    flash.value = `Cadangan @${r.username} dihapus (${res.files} berkas R2${res.bucketAvailable ? '' : '; R2 tidak tersedia di lingkungan ini'})`
    await refresh()
  } catch (e: any) {
    alert(omoErr(e, 'Gagal menghapus cadangan'))
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="Cadangan Cloud" subtitle="Pemakaian cadangan perjalanan & foto per akun (kuota 5 GB). Disimpan 90 hari setelah langganan berakhir." :pending="pending" @refresh="refresh()" />

    <div class="flex flex-wrap items-center gap-3">
      <div class="relative flex-1 min-w-60 max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input v-model="search" type="text" placeholder="Cari username atau nama..."
          class="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400" />
      </div>
      <p class="ml-auto font-mono text-[10px] uppercase tracking-widest text-gray-400">{{ rows.length }} akun · {{ omoFmtBytes(total) }}</p>
    </div>

    <p v-if="flash" class="text-sm text-emerald-500 font-mono">{{ flash }}</p>
    <p v-if="error" class="text-sm text-red-500 font-mono">{{ omoErr(error, 'Gagal memuat cadangan cloud') }}</p>

    <div class="border border-gray-100 dark:border-white/6 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
            <th v-for="h in ['Pengguna', 'Paket', 'Perjalanan', 'Foto', 'Pemakaian', 'Terakhir sinkron', 'Hapus otomatis', 'Aksi']" :key="h"
              class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="pending && !data"><td colspan="8" class="px-4 py-3"><div class="h-4 bg-gray-100 dark:bg-white/6 animate-pulse" /></td></tr>
          <tr v-else-if="!rows.length">
            <td colspan="8" class="px-4 py-16 text-center">
              <Cloud class="w-10 h-10 mx-auto mb-3 opacity-20 text-gray-400" />
              <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Belum ada cadangan cloud</p>
            </td>
          </tr>
          <tr v-for="r in rows" v-else :key="r.userId" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
            <td class="px-4 py-3">
              <div class="font-semibold text-gray-900 dark:text-white">{{ r.name || '—' }}</div>
              <div class="font-mono text-[10px] text-gray-400">@{{ r.username }}</div>
            </td>
            <td class="px-4 py-3"><span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoPlanCls(r.plan)]">{{ OMO_PLAN_LABEL[r.plan] ?? r.plan }}</span></td>
            <td class="px-4 py-3 font-black text-gray-900 dark:text-white">{{ r.trips }}</td>
            <td class="px-4 py-3 font-black text-gray-900 dark:text-white">{{ r.moments }}</td>
            <td class="px-4 py-3 min-w-36">
              <div class="font-mono text-[11px] text-gray-700 dark:text-gray-300">{{ omoFmtBytes(r.bytes) }}</div>
              <div class="h-1 bg-gray-100 dark:bg-white/6 mt-1"><div class="h-1 bg-indigo-500" :style="{ width: pct(r.bytes) + '%' }" /></div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(r.lastMs) }}</td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px]">
              <span v-if="r.purgeAtMs" class="text-yellow-500" :title="`Paket berakhir terdeteksi ${omoFmtDate(r.lapsedMs)}`">{{ omoFmtDate(r.purgeAtMs, false) }} ({{ omoRelative(r.purgeAtMs) }})</span>
              <span v-else class="text-gray-400">—</span>
            </td>
            <td class="px-4 py-3">
              <button :disabled="busy === r.userId" @click="purge(r)" title="Hapus semua cadangan"
                class="p-1.5 border border-gray-200 dark:border-white/10 text-gray-400 hover:border-red-400 hover:text-red-500 disabled:opacity-40">
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="text-[11px] text-gray-400">"Hapus otomatis" diisi pembersih harian Worker konvoi setelah akun tidak lagi berlangganan (90 hari sejak terdeteksi).</p>
  </div>
</template>
