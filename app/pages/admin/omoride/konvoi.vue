<script setup lang="ts">
import { Route, Flag, Square, Trash2, MapPin } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — Konvoi & Laporan — Logic Sekai' })

interface Convoy {
  id: string; code: string; name: string; status: string; leaderUsername: string; leaderName: string
  members: number; destination: string | null; createdMs: number; endedMs: number | null
}
interface Report {
  id: string; type: string; lat: number; lng: number; note: string | null; isPublic: boolean; convoyId: string | null
  username: string; confirms: number; clears: number; createdMs: number; expiresMs: number; active: boolean
}

const convoyStatus = ref<'active' | 'ended'>('active')
const reportAll = ref(false)
const reportType = ref('')

const convoys = await useFetch<{ convoys: Convoy[] }>('/api/admin/omoride/convoys', { query: computed(() => ({ status: convoyStatus.value })) })
const reports = await useFetch<{ reports: Report[] }>('/api/admin/omoride/reports', {
  query: computed(() => ({ all: reportAll.value ? '1' : undefined, type: reportType.value || undefined })),
})
const pending = computed(() => convoys.pending.value || reports.pending.value)
function refreshAll() { convoys.refresh(); reports.refresh() }

const flash = ref('')
const busy = ref('')

async function endConvoy(c: Convoy) {
  if (!confirm(`Akhiri konvoi "${c.name}" (${c.code})? Semua ${c.members} anggota akan diputus dan berbagi lokasi berhenti.`)) return
  busy.value = c.id
  try {
    const r = await $fetch<{ roomNotified: boolean }>(`/api/admin/omoride/convoys/${c.id}/end`, { method: 'POST' })
    flash.value = `Konvoi ${c.code} diakhiri${r.roomNotified ? '' : ' (room real-time tidak terjangkau di lingkungan ini; status D1 sudah diakhiri)'}`
    await convoys.refresh()
  } catch (e: any) {
    alert(omoErr(e, 'Gagal mengakhiri konvoi'))
  } finally {
    busy.value = ''
  }
}

async function deleteReport(r: Report) {
  if (!confirm(`Hapus laporan "${OMO_REPORT_LABEL[r.type] ?? r.type}" dari @${r.username}?`)) return
  busy.value = r.id
  try {
    await $fetch(`/api/admin/omoride/reports/${r.id}`, { method: 'DELETE' })
    flash.value = 'Laporan dihapus'
    await reports.refresh()
  } catch (e: any) {
    alert(omoErr(e, 'Gagal menghapus laporan'))
  } finally {
    busy.value = ''
  }
}

const mapUrl = (r: Report) => `https://www.google.com/maps?q=${r.lat},${r.lng}`
const btn = (on: boolean) => ['px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors border',
  on ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-500']
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="Konvoi & Laporan Jalan" subtitle="Pantau konvoi live dan laporan jalan komunitas; akhiri konvoi atau hapus laporan bermasalah." :pending="pending" @refresh="refreshAll" />
    <p v-if="flash" class="text-sm text-emerald-500 font-mono">{{ flash }}</p>

    <!-- Konvoi -->
    <section class="space-y-3">
      <div class="flex flex-wrap items-center gap-3">
        <h2 class="font-mono text-[11px] uppercase tracking-widest text-gray-500 flex items-center gap-2"><Route class="w-4 h-4" /> Konvoi</h2>
        <div class="flex gap-1.5">
          <button :class="btn(convoyStatus === 'active')" @click="convoyStatus = 'active'">Aktif</button>
          <button :class="btn(convoyStatus === 'ended')" @click="convoyStatus = 'ended'">Selesai</button>
        </div>
      </div>
      <p v-if="convoys.error.value" class="text-sm text-red-500 font-mono">{{ omoErr(convoys.error.value, 'Gagal memuat konvoi') }}</p>
      <div class="border border-gray-100 dark:border-white/6 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
              <th v-for="h in ['Kode', 'Nama', 'Leader', 'Anggota', 'Tujuan', 'Mulai', convoyStatus === 'ended' ? 'Selesai' : 'Aksi']" :key="h"
                class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!convoys.data.value?.convoys.length">
              <td colspan="7" class="px-4 py-10 text-center font-mono text-[10px] uppercase tracking-widest text-gray-400">
                {{ convoyStatus === 'active' ? 'Tidak ada konvoi aktif' : 'Belum ada konvoi selesai' }}
              </td>
            </tr>
            <tr v-for="c in convoys.data.value?.convoys" v-else :key="c.id" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
              <td class="px-4 py-3 font-mono font-black tracking-widest text-gray-900 dark:text-white">{{ c.code }}</td>
              <td class="px-4 py-3 text-gray-800 dark:text-gray-200">{{ c.name }}</td>
              <td class="px-4 py-3">
                <div class="text-gray-900 dark:text-white">{{ c.leaderName }}</div>
                <div class="font-mono text-[10px] text-gray-400">@{{ c.leaderUsername }}</div>
              </td>
              <td class="px-4 py-3 font-black text-gray-900 dark:text-white">{{ c.members }}</td>
              <td class="px-4 py-3 max-w-48 truncate text-gray-600 dark:text-gray-400" :title="c.destination ?? ''">{{ c.destination || '—' }}</td>
              <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">
                {{ omoFmtDate(c.createdMs) }}
                <div class="text-[9px]">{{ omoRelative(c.createdMs) }}</div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <button v-if="c.status === 'active'" :disabled="busy === c.id" @click="endConvoy(c)"
                  class="flex items-center gap-1.5 px-2 py-1 border border-red-500/30 text-red-500 hover:bg-red-500/10 font-mono text-[10px] uppercase tracking-widest disabled:opacity-40">
                  <Square class="w-3 h-3" /> Akhiri
                </button>
                <span v-else class="font-mono text-[10px] text-gray-400">{{ omoFmtDate(c.endedMs) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Laporan jalan -->
    <section class="space-y-3">
      <div class="flex flex-wrap items-center gap-3">
        <h2 class="font-mono text-[11px] uppercase tracking-widest text-gray-500 flex items-center gap-2"><Flag class="w-4 h-4" /> Laporan jalan</h2>
        <div class="flex gap-1.5">
          <button :class="btn(!reportAll)" @click="reportAll = false">Aktif</button>
          <button :class="btn(reportAll)" @click="reportAll = true">Semua</button>
        </div>
        <select v-model="reportType" class="px-3 py-1.5 text-xs border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500">
          <option value="">Semua jenis</option>
          <option v-for="(label, k) in OMO_REPORT_LABEL" :key="k" :value="k">{{ label }}</option>
        </select>
      </div>
      <p v-if="reports.error.value" class="text-sm text-red-500 font-mono">{{ omoErr(reports.error.value, 'Gagal memuat laporan') }}</p>
      <div class="border border-gray-100 dark:border-white/6 overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
              <th v-for="h in ['Jenis', 'Pelapor', 'Lokasi', 'Catatan', 'Suara', 'Dibuat', 'Kedaluwarsa', 'Aksi']" :key="h"
                class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!reports.data.value?.reports.length">
              <td colspan="8" class="px-4 py-10 text-center font-mono text-[10px] uppercase tracking-widest text-gray-400">Tidak ada laporan</td>
            </tr>
            <tr v-for="r in reports.data.value?.reports" v-else :key="r.id" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="font-semibold text-gray-900 dark:text-white">{{ OMO_REPORT_LABEL[r.type] ?? r.type }}</span>
                <div class="font-mono text-[9px] text-gray-400">{{ r.isPublic ? 'publik' : 'privat konvoi' }}{{ r.active ? '' : ' · kedaluwarsa' }}</div>
              </td>
              <td class="px-4 py-3 font-mono text-[11px] text-gray-500">@{{ r.username }}</td>
              <td class="px-4 py-3 whitespace-nowrap">
                <a :href="mapUrl(r)" target="_blank" rel="noopener" class="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-500 hover:underline">
                  <MapPin class="w-3 h-3" /> {{ r.lat.toFixed(5) }}, {{ r.lng.toFixed(5) }}
                </a>
              </td>
              <td class="px-4 py-3 max-w-48 truncate text-gray-600 dark:text-gray-400" :title="r.note ?? ''">{{ r.note || '—' }}</td>
              <td class="px-4 py-3 whitespace-nowrap font-mono text-[11px]"><span class="text-emerald-500">+{{ r.confirms }}</span> / <span class="text-red-400">−{{ r.clears }}</span></td>
              <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(r.createdMs) }}</td>
              <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoRelative(r.expiresMs) }}</td>
              <td class="px-4 py-3">
                <button :disabled="busy === r.id" @click="deleteReport(r)" title="Hapus laporan"
                  class="p-1.5 border border-gray-200 dark:border-white/10 text-gray-400 hover:border-red-400 hover:text-red-500 disabled:opacity-40">
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-[11px] text-gray-400">Maks. 300 laporan terbaru. Laporan yang dihapus langsung hilang dari peta publik; rider di dalam konvoi yang sudah menerimanya bisa masih melihatnya sampai kedaluwarsa.</p>
    </section>
  </div>
</template>
