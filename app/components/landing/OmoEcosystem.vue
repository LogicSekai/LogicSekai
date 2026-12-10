<script setup lang="ts">
import { computed, resolveComponent } from 'vue'
import { ArrowRight, Download, CodeXml, BadgeCheck } from 'lucide-vue-next'
import { omoApps, omoStatusClass, resolveOmoStatus } from '~/data/omo'
import { useGithubReleases, formatDownloads } from '~/composables/useGithubReleases'

/**
 * Beranda: etalase Omo Ecosystem. Data, status rilis, dan jumlah unduhan diambil dari
 * sumber yang sama dengan /omo (app/data/omo.ts + GitHub Releases, di-cache per sesi).
 */
const NuxtLinkComp = resolveComponent('NuxtLink')

const releases = Object.fromEntries(omoApps.map((a) => [a.slug, useGithubReleases(a.githubRepo)]))
const statusOf = computed(() =>
  Object.fromEntries(omoApps.map((a) => [a.slug, resolveOmoStatus(a, releases[a.slug]!.value)])),
)
const anyLoading = computed(() => omoApps.some((a) => releases[a.slug]!.value.loading))
const totalDownloads = computed(() => {
  const values = omoApps
    .map((a) => releases[a.slug]!.value)
    .filter((r) => !r.loading && !r.error && r.releaseCount > 0)
    .map((r) => r.totalDownloads)
  return values.length ? values.reduce((a, b) => a + b, 0) : null
})

const stats = computed(() => [
  { label: 'Aplikasi', value: String(omoApps.length) },
  { label: 'Harga', value: 'Gratis' },
  { label: 'Unduhan APK', value: anyLoading.value ? '…' : formatDownloads(totalDownloads.value) },
])

const highlights = [
  { icon: BadgeCheck, text: 'OmoRide dan OmoVibe tersedia di Google Play' },
  { icon: Download, text: 'APK OmoAuto, OmoWeb, dan OmoZ di GitHub Releases' },
  { icon: CodeXml, text: 'OmoAuto, OmoWeb, dan OmoZ open source' },
]
</script>

<template>
  <!-- Selalu bertema gelap navy (palet Omo), di mode terang maupun gelap -->
  <div class="dark omo-theme">
    <section class="relative overflow-hidden bg-omo-navy-900 border-t border-white/[0.06]">
      <!-- Cahaya oranye & grid halus -->
      <div class="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
        <div class="absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full bg-brand-400/20 blur-[120px]" />
        <div class="absolute -bottom-40 -left-32 w-[420px] h-[420px] rounded-full bg-omo-sky/10 blur-[120px]" />
        <div
          class="absolute inset-0 opacity-[0.07]"
          style="background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 48px 48px;"
        />
      </div>

      <div class="relative container mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <div class="grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-16 items-center">

          <!-- Kiri: pesan utama -->
          <div>
            <div class="flex items-center gap-3 mb-6">
              <span class="text-xs text-brand-400">Omo Ecosystem</span>
              <span class="text-xs px-2 py-0.5 bg-brand-600 text-white">Baru</span>
            </div>

            <h2
              class="font-black uppercase tracking-tight leading-[0.95] text-omo-text"
              style="font-size: clamp(2.25rem, 5vw, 4.25rem)"
            >
              Layar motor OMOWAY-mu,<br>
              <span class="text-brand-400">jauh lebih berguna.</span>
            </h2>

            <p class="mt-6 max-w-xl text-omo-muted text-sm sm:text-base leading-relaxed">
              Kumpulan aplikasi Android gratis buatan Logic Sekai untuk pengendara OMOWAY:
              dasbor berkendara, Android Auto, YouTube di layar motor saat parkir, sampai soundboard.
              Pasang yang kamu perlukan saja.
            </p>

            <ul class="mt-7 space-y-2.5">
              <li v-for="h in highlights" :key="h.text" class="flex items-center gap-3 text-sm text-omo-text">
                <component :is="h.icon" class="w-4 h-4 text-brand-400 shrink-0" />
                {{ h.text }}
              </li>
            </ul>

            <div class="mt-9 flex flex-col sm:flex-row gap-3">
              <NuxtLink
                to="/omo"
                class="group inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-lg shadow-brand-400/30 transition-colors"
              >
                Jelajahi Omo Ecosystem
                <ArrowRight class="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </NuxtLink>
              <NuxtLink
                to="/omo/omoride"
                class="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-omo-navy-600 text-omo-text hover:border-brand-400 hover:text-brand-400 font-semibold text-sm transition-colors"
              >
                <Download class="w-3.5 h-3.5" />
                Unduh OmoRide
              </NuxtLink>
            </div>

            <dl class="mt-10 grid grid-cols-3 max-w-md border border-omo-navy-600 divide-x divide-omo-navy-600">
              <div v-for="s in stats" :key="s.label" class="px-4 py-3">
                <dt class="text-xs text-omo-subtle">{{ s.label }}</dt>
                <dd class="mt-1 font-black text-lg text-omo-text">{{ s.value }}</dd>
              </div>
            </dl>
          </div>

          <!-- Kanan: kartu aplikasi -->
          <div class="grid sm:grid-cols-2 gap-3">
            <component
              :is="app.hasDetail ? NuxtLinkComp : 'div'"
              v-for="(app, i) in omoApps"
              :key="app.slug"
              v-bind="app.hasDetail ? { to: `/omo/${app.slug}` } : {}"
              class="group relative flex flex-col p-5 rounded-2xl border transition-colors"
              :class="[
                app.hasDetail
                  ? 'bg-omo-navy-800 border-omo-navy-600 hover:border-brand-400/60 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-400/10'
                  : 'bg-omo-navy-800/50 border-omo-navy-600/60',
                i === 0 && omoApps.length % 2 ? 'sm:col-span-2' : '',
              ]"
            >
              <div class="flex items-start justify-between gap-3">
                <img
                  v-if="app.iconSrc"
                  :src="app.iconSrc"
                  :alt="`Ikon ${app.name}`"
                  width="44"
                  height="44"
                  loading="lazy"
                  class="w-11 h-11 rounded-[13px] shadow-md shadow-brand-400/25 group-hover:scale-105 transition-transform"
                >
                <div v-else class="w-11 h-11 rounded-[13px] bg-white/5 flex items-center justify-center">
                  <component :is="app.icon" class="w-5 h-5 text-omo-subtle" />
                </div>
                <span
                  class="text-xs px-1.5 py-0.5 border whitespace-nowrap"
                  :class="omoStatusClass[statusOf[app.slug]!.key]"
                >
                  {{ statusOf[app.slug]!.label }}
                </span>
              </div>
              <h3 class="mt-4 font-black text-base uppercase tracking-tight text-omo-text">{{ app.name }}</h3>
              <p class="mt-1 text-xs text-omo-muted leading-snug">{{ app.tagline }}</p>
              <span
                v-if="app.hasDetail"
                class="mt-4 inline-flex items-center gap-1.5 text-xs text-omo-subtle group-hover:text-brand-400 transition-colors"
              >
                Lihat detail <ArrowRight class="w-3 h-3" />
              </span>
            </component>
          </div>
        </div>

        <p class="mt-14 lg:mt-16 text-xs text-omo-subtle">
          Proyek independen Logic Sekai — tidak berafiliasi dengan OMOWAY, Google, maupun Android Auto.
        </p>
      </div>
    </section>
  </div>
</template>
