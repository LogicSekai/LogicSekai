<script setup lang="ts">
import { Search, Crown, Plus, Trash2, X, Save, Lock } from 'lucide-vue-next'

definePageMeta({ layout: 'superadmin', middleware: 'superadmin' })
useHead({ title: 'OmoRide — Langganan — Logic Sekai' })

interface Ent {
  username: string
  name: string
  plan: string
  effectivePlan: string
  state: string
  source: string
  status: string
  expiresMs: number | null
  autoRenew: boolean
  note: string | null
  createdMs: number
  updatedMs: number
  editable: boolean
}

const search = ref('')
const filter = ref<'all' | 'active' | 'inactive'>('all')
const debounced = ref('')
let t: ReturnType<typeof setTimeout>
watch(search, (v) => { clearTimeout(t); t = setTimeout(() => { debounced.value = v.trim() }, 350) })

const { data, pending, refresh, error } = await useFetch<{ enforced: boolean; entitlements: Ent[] }>('/api/admin/omoride/entitlements', {
  query: computed(() => ({ q: debounced.value || undefined, filter: filter.value === 'all' ? undefined : filter.value })),
})
const list = computed(() => data.value?.entitlements ?? [])

// ─── Beri / ubah paket ────────────────────────────────────────────
const formOpen = ref(false)
const form = reactive({ username: '', plan: 'plus' as 'plus' | 'klub', days: '' as string | number, note: '' })
const saving = ref(false)
const formError = ref('')
const flash = ref('')

function openGrant(e?: Ent) {
  form.username = e?.username ?? ''
  form.plan = e?.plan === 'klub' ? 'klub' : 'plus'
  form.days = ''
  form.note = e?.note ?? ''
  formError.value = ''
  formOpen.value = true
}

async function submitGrant() {
  saving.value = true
  formError.value = ''
  try {
    const days = form.days === '' || form.days == null ? null : Number(form.days)
    await $fetch('/api/admin/omoride/entitlements', {
      method: 'POST',
      body: { username: form.username, plan: form.plan, days, note: form.note || null },
    })
    flash.value = `Paket ${OMO_PLAN_LABEL[form.plan]} diberikan ke @${form.username.replace(/^@/, '')}`
    formOpen.value = false
    await refresh()
  } catch (e: any) {
    formError.value = omoErr(e, 'Gagal menyimpan')
  } finally {
    saving.value = false
  }
}

async function revoke(e: Ent) {
  if (!confirm(`Cabut paket ${OMO_PLAN_LABEL[e.plan] ?? e.plan} dari @${e.username}? Akun kembali ke paket Gratis.`)) return
  try {
    await $fetch('/api/admin/omoride/entitlements', { method: 'POST', body: { username: e.username, plan: 'free' } })
    flash.value = `Paket @${e.username} dicabut`
    await refresh()
  } catch (err: any) {
    alert(omoErr(err, 'Gagal mencabut paket'))
  }
}
</script>

<template>
  <div class="p-6 space-y-6">
    <AdminOmorideNav title="Langganan" subtitle="Hak paket Plus/Klub per akun. Beri atau cabut paket manual (uji coba, beta, kompensasi)." :pending="pending" @refresh="refresh()" />

    <div class="flex flex-wrap items-center gap-3">
      <div class="relative flex-1 min-w-60 max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input v-model="search" type="text" placeholder="Cari username atau nama..."
          class="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400" />
      </div>
      <div class="flex gap-1.5">
        <button v-for="f in [{ k: 'all', l: 'Semua' }, { k: 'active', l: 'Berlaku' }, { k: 'inactive', l: 'Tidak berlaku' }]" :key="f.k"
          @click="filter = f.k as any"
          :class="['px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors border',
            filter === f.k ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-500']">
          {{ f.l }}
        </button>
      </div>
      <button @click="openGrant()" class="ml-auto flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-mono text-[10px] uppercase tracking-widest transition-colors">
        <Plus class="w-3.5 h-3.5" /> Beri paket
      </button>
    </div>

    <p v-if="flash" class="text-sm text-emerald-500 font-mono">{{ flash }}</p>
    <p v-if="error" class="text-sm text-red-500 font-mono">{{ omoErr(error, 'Gagal memuat langganan') }}</p>
    <p v-if="data && !data.enforced" class="text-xs text-yellow-600 dark:text-yellow-400 border border-yellow-500/30 bg-yellow-500/5 px-3 py-2">
      Batas paket belum diberlakukan (NUXT_OMORIDE_PLANS_ENFORCED off): pengguna gratis tetap memakai batas lama; pelanggan mendapat yang terbaik dari keduanya.
    </p>

    <div class="border border-gray-100 dark:border-white/6 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-gray-50 dark:bg-white/3 border-b border-gray-100 dark:border-white/6">
            <th v-for="h in ['Pengguna', 'Paket', 'Status', 'Sumber', 'Berlaku sampai', 'Catatan', 'Diperbarui', 'Aksi']" :key="h"
              class="text-left px-4 py-3 font-mono text-[10px] uppercase tracking-widest text-gray-400 whitespace-nowrap">{{ h }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="pending && !data"><td colspan="8" class="px-4 py-3"><div class="h-4 bg-gray-100 dark:bg-white/6 animate-pulse" /></td></tr>
          <tr v-else-if="!list.length">
            <td colspan="8" class="px-4 py-16 text-center">
              <Crown class="w-10 h-10 mx-auto mb-3 opacity-20 text-gray-400" />
              <p class="font-mono text-[10px] uppercase tracking-widest text-gray-400">Tidak ada hak langganan</p>
            </td>
          </tr>
          <tr v-for="e in list" v-else :key="e.username" class="border-b border-gray-100 dark:border-white/6 last:border-0 hover:bg-gray-50 dark:hover:bg-white/2">
            <td class="px-4 py-3">
              <div class="font-semibold text-gray-900 dark:text-white">{{ e.name }}</div>
              <div class="font-mono text-[10px] text-gray-400">@{{ e.username }}</div>
            </td>
            <td class="px-4 py-3">
              <span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoPlanCls(e.plan)]">{{ OMO_PLAN_LABEL[e.plan] ?? e.plan }}</span>
            </td>
            <td class="px-4 py-3">
              <span :class="['inline-flex px-2 py-0.5 border text-[10px] font-mono uppercase tracking-widest', omoStateCls(e.state)]">{{ e.state }}</span>
              <div v-if="e.status !== 'active'" class="font-mono text-[9px] text-gray-400 mt-0.5">{{ e.status }}</div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              {{ OMO_SOURCE_LABEL[e.source] ?? e.source }}
              <div v-if="e.autoRenew" class="font-mono text-[9px] text-gray-400">perpanjang otomatis</div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div class="font-mono text-[11px] text-gray-700 dark:text-gray-300">{{ e.expiresMs ? omoFmtDate(e.expiresMs) : 'Tanpa batas' }}</div>
              <div v-if="e.expiresMs" class="font-mono text-[9px] text-gray-400">{{ omoRelative(e.expiresMs) }}</div>
            </td>
            <td class="px-4 py-3 max-w-48 truncate text-gray-600 dark:text-gray-400" :title="e.note ?? ''">{{ e.note || '—' }}</td>
            <td class="px-4 py-3 whitespace-nowrap font-mono text-[10px] text-gray-400">{{ omoFmtDate(e.updatedMs) }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <template v-if="e.editable">
                <button @click="openGrant(e)" class="px-2 py-1 border border-gray-200 dark:border-white/10 text-gray-500 hover:border-indigo-400 hover:text-indigo-500 font-mono text-[10px] uppercase tracking-widest mr-1">Ubah</button>
                <button v-if="e.source === 'admin'" @click="revoke(e)" title="Cabut paket" class="p-1.5 border border-gray-200 dark:border-white/10 text-gray-400 hover:border-red-400 hover:text-red-500 align-middle">
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </template>
              <span v-else class="inline-flex items-center gap-1 font-mono text-[10px] text-gray-400" title="Langganan berbayar dikelola lewat Midtrans/Google Play, tidak diubah dari panel">
                <Lock class="w-3 h-3" /> berbayar
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="text-[11px] text-gray-400">Maks. 500 baris terbaru. Hak dari pembayaran (web/Google Play) tidak bisa ditimpa dari panel; refund/pembatalan Play datang lewat RTDN.</p>
  </div>

  <Teleport to="body">
    <div v-if="formOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" @click.self="formOpen = false">
      <div class="w-full max-w-md bg-white dark:bg-ink-panel border border-gray-200 dark:border-white/10 shadow-2xl">
        <div class="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/6">
          <p class="font-mono text-[10px] uppercase tracking-widest text-indigo-400">// BERI PAKET OMORIDE</p>
          <button @click="formOpen = false" class="text-gray-400 hover:text-gray-600 dark:hover:text-white"><X class="w-5 h-5" /></button>
        </div>
        <form class="px-5 py-4 space-y-4" @submit.prevent="submitGrant">
          <div>
            <label class="block font-mono text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Username</label>
            <input v-model="form.username" required placeholder="mis. omoride_review"
              class="w-full px-3 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-mono text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Paket</label>
              <select v-model="form.plan" class="w-full px-3 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500">
                <option value="plus">Plus</option>
                <option value="klub">Klub</option>
              </select>
            </div>
            <div>
              <label class="block font-mono text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Lama (hari)</label>
              <input v-model="form.days" type="number" min="1" max="3650" placeholder="kosong = tanpa batas"
                class="w-full px-3 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400" />
            </div>
          </div>
          <div>
            <label class="block font-mono text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">Catatan (opsional)</label>
            <input v-model="form.note" maxlength="200" placeholder="mis. peninjau Google Play"
              class="w-full px-3 py-2 text-sm border border-gray-200 dark:border-white/10 bg-white dark:bg-white/4 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400" />
          </div>
          <p class="text-[11px] text-gray-400">Masa berlaku dihitung dari sekarang (menggantikan masa sebelumnya). Akun dengan langganan berbayar aktif ditolak.</p>
          <p v-if="formError" class="text-sm text-red-500 font-mono">{{ formError }}</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="formOpen = false" class="px-4 py-2 border border-gray-200 dark:border-white/10 text-gray-500 font-mono text-[10px] uppercase tracking-widest hover:border-gray-400">Batal</button>
            <button type="submit" :disabled="saving" class="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-mono text-[10px] uppercase tracking-widest disabled:opacity-50">
              <Save class="w-3.5 h-3.5" /> {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
