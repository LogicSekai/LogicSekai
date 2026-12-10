<template>
  <div>
    <!-- Breadcrumb -->
    <div class="container mx-auto px-6 lg:px-10 pt-6">
      <nav class="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2" aria-label="Breadcrumb">
        <NuxtLink to="/omo" class="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">Omo Ecosystem</NuxtLink>
        <ChevronRight class="w-3 h-3" />
        <span class="text-gray-900 dark:text-white">{{ app.name }}</span>
      </nav>
    </div>

    <!-- Hero -->
    <section class="container mx-auto px-6 lg:px-10 py-10 lg:py-14">
      <div class="flex items-center gap-3 mb-5">
        <img :src="app.iconSrc!" :alt="`Ikon ${app.name}`" width="56" height="56" class="w-14 h-14 rounded-[16px] shadow-lg shadow-brand-400/30">
        <span class="text-xs px-2 py-1 border" :class="omoStatusClass[status.key]">{{ status.label }}</span>
      </div>
      <h1 class="font-black text-4xl lg:text-5xl uppercase tracking-tight text-gray-900 dark:text-white">{{ app.name }}</h1>
      <p class="text-base font-semibold text-brand-600 dark:text-brand-400 mt-2">{{ app.tagline }}</p>
      <p class="text-sm lg:text-base text-gray-500 dark:text-gray-400 mt-5 max-w-2xl leading-relaxed">{{ intro }}</p>

      <div class="flex flex-wrap gap-3 mt-8">
        <a
          :href="app.playUrl!"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 px-5 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
        >
          <Play class="w-3.5 h-3.5" /> Pasang dari Google Play
        </a>
        <NuxtLink
          :to="privacyUrl"
          class="inline-flex items-center gap-2 px-5 py-3 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 font-semibold text-sm transition-colors"
        >
          Kebijakan privasi
        </NuxtLink>
      </div>
      <p class="text-xs text-gray-500 dark:text-gray-400 mt-3">{{ priceNote }}</p>
    </section>

    <!-- Tangkapan layar -->
    <section class="container mx-auto px-6 lg:px-10 pb-14" aria-label="Tangkapan layar">
      <div class="grid gap-4" :class="portrait ? 'grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2'">
        <img
          v-for="s in screenshots"
          :key="s.src"
          :src="s.src"
          :alt="s.alt"
          :width="portrait ? 600 : 1024"
          :height="portrait ? 1066 : 500"
          class="w-full h-auto rounded-2xl border border-gray-100 dark:border-white/6"
        >
      </div>
    </section>

    <!-- Fitur -->
    <section class="border-t border-gray-100 dark:border-white/6">
      <div class="container mx-auto px-6 lg:px-10 py-14">
        <h2 class="font-black text-xl lg:text-2xl uppercase tracking-tight text-gray-900 dark:text-white mb-8">Yang bisa dilakukan {{ app.name }}</h2>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-100 dark:bg-white/6 border border-gray-100 dark:border-white/6">
          <div v-for="f in features" :key="f.title" class="bg-white dark:bg-ink p-6">
            <component :is="f.icon" class="w-5 h-5 text-brand-600 dark:text-brand-400 mb-4" />
            <h3 class="font-bold text-sm text-gray-900 dark:text-white">{{ f.title }}</h3>
            <p class="text-sm text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">{{ f.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Cara mulai + info -->
    <section class="border-t border-gray-100 dark:border-white/6">
      <div class="container mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-[1.4fr_1fr] gap-10">
        <div>
          <h2 class="font-black text-xl lg:text-2xl uppercase tracking-tight text-gray-900 dark:text-white mb-8">Cara mulai</h2>
          <ol class="ml-3 border-l border-gray-200 dark:border-white/10">
            <li v-for="(step, i) in steps" :key="step.title" class="relative pl-8 pb-7 last:pb-0">
              <span class="absolute -left-3 top-0 w-6 h-6 bg-white dark:bg-ink border border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-bold flex items-center justify-center">{{ i + 1 }}</span>
              <h3 class="font-bold text-sm text-gray-900 dark:text-white">{{ step.title }}</h3>
              <p class="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{{ step.desc }}</p>
            </li>
          </ol>
        </div>

        <aside class="border border-gray-100 dark:border-white/6 h-fit">
          <h2 class="px-6 py-4 border-b border-gray-100 dark:border-white/6 font-black text-sm uppercase tracking-tight text-gray-900 dark:text-white">Info aplikasi</h2>
          <dl class="divide-y divide-gray-100 dark:divide-white/6">
            <div v-for="row in specs" :key="row.label" class="px-6 py-3 flex justify-between gap-4 text-sm">
              <dt class="text-gray-500 dark:text-gray-400 shrink-0">{{ row.label }}</dt>
              <dd class="text-gray-900 dark:text-white text-right font-medium min-w-0 break-words">{{ row.value }}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>

    <!-- FAQ -->
    <section class="border-t border-gray-100 dark:border-white/6">
      <div class="container mx-auto px-6 lg:px-10 py-14">
        <h2 class="font-black text-xl lg:text-2xl uppercase tracking-tight text-gray-900 dark:text-white mb-6">Pertanyaan umum</h2>
        <div class="max-w-3xl border border-gray-100 dark:border-white/6 divide-y divide-gray-100 dark:divide-white/6">
          <details v-for="q in faqs" :key="q.q" class="group">
            <summary class="px-5 py-4 cursor-pointer list-none flex items-center justify-between gap-4 text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-white/3">
              {{ q.q }}
              <Plus class="w-4 h-4 text-gray-400 shrink-0 transition-transform group-open:rotate-45" />
            </summary>
            <p class="px-5 pb-4 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{{ q.a }}</p>
          </details>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { ChevronRight, Play, Plus } from 'lucide-vue-next'
import { omoStatusClass, resolveOmoStatus, type OmoApp } from '~/data/omo'

/** Halaman detail untuk aplikasi Omo yang didistribusikan lewat Google Play (OmoRide, OmoVibe). */
const props = defineProps<{
  app: OmoApp
  intro: string
  priceNote: string
  privacyUrl: string
  screenshots: { src: string; alt: string }[]
  /** Tangkapan layar tegak (HP); tanpa ini dianggap mendatar */
  portrait?: boolean
  features: { icon: Component; title: string; desc: string }[]
  steps: { title: string; desc: string }[]
  specs: { label: string; value: string }[]
  faqs: { q: string; a: string }[]
}>()

const status = resolveOmoStatus(props.app)
</script>
