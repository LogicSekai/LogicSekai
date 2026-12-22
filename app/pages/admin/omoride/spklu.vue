<script setup lang="ts">
import { Check, ChevronLeft, ChevronRight, MapPin, Pencil, Plus, Trash2, X } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — SPKLU — Logic Sekai' })

type Status = 'pending' | 'approved' | 'rejected' | 'removed'
interface Station {
  id: string; name: string; lat: number; lng: number; sockets: string[]; fee: string; hours: string; note: string
  motorcycle: boolean; status: Status; accuracyM: number | null; username: string | null; createdMs: number
}

const STATUSES: { key: Status; label: string }[] = [
  { key: 'pending', label: 'Menunggu' }, { key: 'approved', label: 'Disetujui' }, { key: 'rejected', label: 'Ditolak' }, { key: 'removed', label: 'Dihapus' },
]
const SOCKET_GROUPS: { label: string; items: Record<string, string> }[] = [
  { label: 'AC', items: { plug: 'Stopkontak', cee: 'CEE (industri)', type1: 'Type 1 (J1772)', type2: 'Type 2', gbt_ac: 'GB/T AC', nacs_ac: 'NACS / Tesla AC' } },
  { label: 'DC', items: { ccs1: 'CCS1', ccs2: 'CCS2', chademo: 'CHAdeMO', gbt_dc: 'GB/T DC', nacs_dc: 'NACS / Tesla DC', chaoji: 'ChaoJi', type6: 'Type 6 (motor)' } },
  { label: 'Lainnya', items: { swap: 'Tukar baterai', other: 'Lainnya' } },
]
const SOCKETS: Record<string, string> = Object.assign({}, ...SOCKET_GROUPS.map((g) => g.items))
const FEES: Record<string, string> = { '': 'Tidak diketahui', free: 'Gratis', paid: 'Berbayar' }

const status = ref<Status>('pending')
const search = ref('')
const q = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(search, (v) => { clearTimeout(timer); timer = setTimeout(() => { q.value = v }, 300) })
onBeforeUnmount(() => clearTimeout(timer))

const page = ref(1)
// Sinkron: halaman kembali ke 1 sebelum permintaan dengan saringan baru dikirim.
watch([status, q], () => { page.value = 1 }, { flush: 'sync' })

const { data, pending, refresh, error } = await useFetch<{ stations: Station[]; counts: Record<string, number>; page: number; pages: number; total: number; pageSize: number }>('/api/admin/omoride/stations', {
  query: computed(() => ({ status: status.value, q: q.value || undefined, page: page.value })),
})
// Server memundurkan halaman bila isinya sudah habis, mis. setelah tempat terakhir disetujui.
watch(data, (d) => { if (d && d.page !== page.value && !pending.value) page.value = d.page })

const flash = ref('')
const busy = ref('')

async function setStatus(s: Station, to: Status, done: string) {
  if (to === 'removed' && !confirm(`Hapus "${s.name}"? Tempat ini juga hilang dari HP semua pengguna.`)) return
  busy.value = s.id
  try {
    await $fetch(`/api/admin/omoride/stations/${s.id}`, { method: 'PATCH', body: { status: to } })
    flash.value = `"${s.name}" ${done}`
    await refresh()
  } catch (e: any) {
    alert(omoErr(e, 'Gagal mengubah status'))
  } finally {
    busy.value = ''
  }
}

// Form tambah / ubah
const blank = () => ({ id: '', name: '', coords: '', sockets: [] as string[], fee: '', hours: '', note: '', motorcycle: true })
const form = ref<ReturnType<typeof blank> | null>(null)
const formError = ref('')
const saving = ref(false)

function edit(s: Station) {
  formError.value = ''
  form.value = { id: s.id, name: s.name, coords: `${s.lat}, ${s.lng}`, sockets: [...s.sockets], fee: s.fee, hours: s.hours, note: s.note, motorcycle: s.motorcycle }
}
function add() {
  formError.value = ''
  form.value = blank()
}
async function save() {
  const f = form.value
  if (!f) return
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(f.coords)
  if (!m) { formError.value = 'Isi koordinat seperti -7.966620, 112.632632'; return }
  saving.value = true
  formError.value = ''
  const body = { name: f.name, lat: Number(m[1]), lng: Number(m[2]), sockets: f.sockets, fee: f.fee, hours: f.hours, note: f.note, motorcycle: f.motorcycle }
  try {
    if (f.id) await $fetch(`/api/admin/omoride/stations/${f.id}`, { method: 'PATCH', body })
    else await $fetch('/api/admin/omoride/stations', { method: 'POST', body })
    flash.value = `"${f.name}" ${f.id ? 'diperbarui' : 'ditambahkan'}`
    form.value = null
    await refresh()
  } catch (e: any) {
    formError.value = omoErr(e, 'Gagal menyimpan')
  } finally {
    saving.value = false
  }
}

const mapUrl = (s: Station) => `https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=18/${s.lat}/${s.lng}`
const btn = (on: boolean) => ['px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors border',
  on ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-500']
const field = 'w-full px-3 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500'
const icon = 'p-1.5 border border-gray-200 dark:border-white/10 text-gray-400 disabled:opacity-40'
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="SPKLU" subtitle="Tempat isi daya yang ditandai pengguna. Yang disetujui tampil dan tersimpan offline di OmoRide semua pengguna." :pending="pending" @refresh="refresh()" />
    <p v-if="flash" role="status" class="text-sm text-emerald-500 font-mono">{{ flash }}</p>

    <div class="flex flex-wrap items-center gap-3">
      <div class="flex flex-wrap gap-1.5">
        <button v-for="s in STATUSES" :key="s.key" :class="btn(status === s.key)" @click="status = s.key">{{ s.label }} ({{ data?.counts[s.key] ?? 0 }})</button>
      </div>
      <input v-model="search" type="search" placeholder="Cari nama" aria-label="Cari nama" :class="[field, 'max-w-56']">
      <button class="flex items-center gap-1.5" :class="btn(true)" @click="add"><Plus class="w-3 h-3" /> Tambah</button>
    </div>

    <form v-if="form" class="grid gap-3 sm:grid-cols-2 border border-gray-200 dark:border-white/10 p-4" @submit.prevent="save">
      <label class="text-xs text-gray-500 dark:text-gray-400 space-y-1">Nama<input v-model="form.name" required minlength="3" maxlength="80" :class="field"></label>
      <label class="text-xs text-gray-500 dark:text-gray-400 space-y-1">Koordinat<input v-model="form.coords" required placeholder="-7.966620, 112.632632" :class="field"></label>
      <label class="text-xs text-gray-500 dark:text-gray-400 space-y-1">Biaya
        <select v-model="form.fee" :class="field"><option v-for="(label, k) in FEES" :key="k" :value="k">{{ label }}</option></select>
      </label>
      <label class="text-xs text-gray-500 dark:text-gray-400 space-y-1">Jam buka<input v-model="form.hours" placeholder="24/7 atau 08:00-22:00" maxlength="20" :class="field"></label>
      <fieldset v-for="g in SOCKET_GROUPS" :key="g.label" class="sm:col-span-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-700 dark:text-gray-300">
        <legend class="text-xs text-gray-500 dark:text-gray-400 mb-1">Colokan {{ g.label }}</legend>
        <label v-for="(label, k) in g.items" :key="k" class="flex items-center gap-1.5"><input v-model="form.sockets" type="checkbox" :value="k"> {{ label }}</label>
      </fieldset>
      <label class="sm:col-span-2 text-xs text-gray-500 dark:text-gray-400 space-y-1">Catatan<input v-model="form.note" maxlength="200" :class="field"></label>
      <label class="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300"><input v-model="form.motorcycle" type="checkbox"> Bisa untuk motor</label>
      <div class="flex items-center justify-end gap-2">
        <button type="button" :class="btn(false)" @click="form = null">Batal</button>
        <button type="submit" :disabled="saving" :class="btn(true)" class="disabled:opacity-40">{{ saving ? 'Menyimpan…' : 'Simpan' }}</button>
      </div>
      <p v-if="formError" role="alert" class="sm:col-span-2 text-sm text-red-500">{{ formError }}</p>
      <p v-if="!form.id" class="sm:col-span-2 text-[11px] text-gray-400">Pakai data sendiri, dari operator, atau sumber berlisensi terbuka. Jangan menyalin daftar dari Google Maps. Tempat yang ditambah admin langsung disetujui.</p>
    </form>

    <p v-if="error" class="text-sm text-red-500 font-mono">{{ omoErr(error, 'Gagal memuat SPKLU') }}</p>
    <div class="border border-gray-100 dark:border-white/6 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
            <th v-for="h in ['Tempat', 'Lokasi', 'Keterangan', 'Catatan', 'Penanda', 'Aksi']" :key="h"
              class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!data?.stations.length">
            <td colspan="6" class="px-4 py-10 text-center font-mono text-[10px] uppercase tracking-widest text-gray-400">Tidak ada tempat</td>
          </tr>
          <tr v-for="s in data?.stations" v-else :key="s.id" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
            <td class="px-4 py-3 font-semibold text-gray-900 dark:text-white">{{ s.name }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <a :href="mapUrl(s)" target="_blank" rel="noopener" class="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-500 hover:underline">
                <MapPin class="w-3 h-3" /> {{ s.lat.toFixed(5) }}, {{ s.lng.toFixed(5) }}
              </a>
              <div v-if="s.accuracyM" class="font-mono text-[10px]" :class="s.accuracyM > 30 ? 'text-amber-500' : 'text-gray-400'">akurasi ±{{ s.accuracyM }} m</div>
            </td>
            <td class="px-4 py-3 text-gray-600 dark:text-gray-400">
              {{ s.sockets.map((x) => SOCKETS[x] ?? x).join(', ') || 'Colokan tidak diketahui' }}
              <div class="text-[11px]">{{ [s.fee ? FEES[s.fee] : '', s.hours === '24/7' ? '24 jam' : s.hours, s.motorcycle ? '' : 'Bukan untuk motor'].filter(Boolean).join(' · ') }}</div>
            </td>
            <td class="px-4 py-3 max-w-56 text-gray-600 dark:text-gray-400 break-words">{{ s.note || '—' }}</td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-gray-500">
              {{ s.username ? '@' + s.username : 'admin / akun dihapus' }}
              <div class="text-[10px] text-gray-400">{{ omoFmtDate(s.createdMs) }}</div>
            </td>
            <td class="px-4 py-3">
              <div class="flex gap-1.5">
                <button v-if="s.status !== 'approved'" :disabled="busy === s.id" title="Setujui" aria-label="Setujui" :class="icon" class="hover:border-emerald-400 hover:text-emerald-500" @click="setStatus(s, 'approved', 'disetujui')"><Check class="w-3.5 h-3.5" /></button>
                <button v-if="s.status === 'pending'" :disabled="busy === s.id" title="Tolak" aria-label="Tolak" :class="icon" class="hover:border-amber-400 hover:text-amber-500" @click="setStatus(s, 'rejected', 'ditolak')"><X class="w-3.5 h-3.5" /></button>
                <button :disabled="busy === s.id" title="Ubah" aria-label="Ubah" :class="icon" class="hover:border-indigo-400 hover:text-indigo-500" @click="edit(s)"><Pencil class="w-3.5 h-3.5" /></button>
                <button v-if="s.status === 'approved'" :disabled="busy === s.id" title="Hapus" aria-label="Hapus" :class="icon" class="hover:border-red-400 hover:text-red-500" @click="setStatus(s, 'removed', 'dihapus')"><Trash2 class="w-3.5 h-3.5" /></button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="data && data.total > 0" aria-label="Halaman" class="flex flex-wrap items-center justify-between gap-3">
      <p class="font-mono text-[11px] text-gray-500" aria-live="polite">
        {{ (data.page - 1) * data.pageSize + 1 }}–{{ (data.page - 1) * data.pageSize + data.stations.length }} dari {{ data.total }} tempat
      </p>
      <div v-if="data.pages > 1" class="flex items-center gap-2">
        <button :disabled="pending || data.page <= 1" aria-label="Halaman sebelumnya" :class="icon" class="hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40" @click="page = data.page - 1"><ChevronLeft class="w-3.5 h-3.5" /></button>
        <span class="font-mono text-[11px] text-gray-500">{{ data.page }} / {{ data.pages }}</span>
        <button :disabled="pending || data.page >= data.pages" aria-label="Halaman berikutnya" :class="icon" class="hover:border-indigo-400 hover:text-indigo-500 disabled:opacity-40" @click="page = data.page + 1"><ChevronRight class="w-3.5 h-3.5" /></button>
      </div>
    </nav>
  </div>
</template>
