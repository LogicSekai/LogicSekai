<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'

defineProps<{ title: string; subtitle?: string; pending?: boolean }>()
defineEmits<{ refresh: [] }>()

const TABS = [
  { to: '/admin/omoride', label: 'Ringkasan' },
  { to: '/admin/omoride/langganan', label: 'Langganan' },
  { to: '/admin/omoride/pembelian', label: 'Pembelian' },
  { to: '/admin/omoride/konvoi', label: 'Konvoi & Laporan' },
  { to: '/admin/omoride/spklu', label: 'SPKLU' },
  { to: '/admin/omoride/cloud', label: 'Cadangan Cloud' },
]
const route = useRoute()
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <div>
        <p class="font-mono text-[10px] tracking-[0.2em] uppercase text-indigo-500 mb-1">// OMORIDE</p>
        <h1 class="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white">{{ title }}</h1>
        <p v-if="subtitle" class="text-sm text-gray-500 dark:text-gray-400 mt-1">{{ subtitle }}</p>
      </div>
      <button
        @click="$emit('refresh')"
        :disabled="pending"
        class="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-500 font-mono text-[10px] uppercase tracking-widest transition-colors disabled:opacity-40"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': pending }" />
        Refresh
      </button>
    </div>
    <nav class="flex flex-wrap gap-1.5">
      <NuxtLink
        v-for="t in TABS"
        :key="t.to"
        :to="t.to"
        :class="[
          'px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors border',
          route.path === t.to
            ? 'bg-indigo-600 text-white border-indigo-600'
            : 'border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-500'
        ]"
      >{{ t.label }}</NuxtLink>
    </nav>
  </div>
</template>
