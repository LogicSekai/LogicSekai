<script setup lang="ts">
const marqueeItems = [
  'LOGIC SEKAI', 'KREATOR DIGITAL', 'PAYMENT GATEWAY',
  'PRODUK DIGITAL', 'MARKETPLACE', 'INDONESIA',
  'LOGIC SEKAI', 'KREATOR DIGITAL', 'PAYMENT GATEWAY',
  'PRODUK DIGITAL', 'MARKETPLACE', 'INDONESIA',
]
</script>

<template>
  <section class="relative bg-white dark:bg-ink overflow-hidden">

    <!-- Subtle grid pattern -->
    <div class="absolute inset-0 pointer-events-none select-none"
      aria-hidden="true"
      style="background-image: linear-gradient(color-mix(in srgb, var(--color-indigo-500) 4%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-indigo-500) 4%, transparent) 1px, transparent 1px); background-size: 80px 80px;">
    </div>

    <!-- Main hero content -->
    <div
      class="hero-in relative z-10 container mx-auto px-6 lg:px-10 min-h-[calc(100svh-3.5rem)] flex flex-col justify-between"
    >

      <!-- Center block -->
      <div class="flex-1 flex flex-col justify-center py-10 lg:py-12">

        <!-- Section label -->
        <p class="mb-6 lg:mb-8 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Platform kreator digital</p>

        <!-- Headline -->
        <h1 class="font-black tracking-tight leading-[0.9] uppercase min-w-0 [overflow-wrap:break-word]"
          style="font-size: clamp(2.25rem, 7.5vw, 7rem)">
          <span class="block text-gray-900 dark:text-white">KARYA</span>
          <span class="block text-gray-900 dark:text-white">DIGITAL,</span>
          <span class="block text-indigo-600 dark:text-indigo-400">PENGHASILAN</span>
          <span class="block text-indigo-600 dark:text-indigo-400">NYATA.</span>
        </h1>

        <!-- Subtitle + CTA row -->
        <div class="mt-8 lg:mt-10 flex flex-col lg:flex-row items-start lg:items-end gap-8">
          <p class="text-gray-600 dark:text-gray-400 text-lg leading-relaxed max-w-sm">
            Jual produk digital dengan payment gateway milik sendiri.
            Tanpa potongan platform, tanpa batasan.
          </p>
          <div class="flex flex-col sm:flex-row gap-3 lg:ml-auto">
            <NuxtLink
              to="/auth/register"
              class="group inline-flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition-colors"
            >
              Mulai gratis
              <svg aria-hidden="true" class="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </NuxtLink>
            <NuxtLink
              to="/products"
              class="inline-flex items-center gap-2 px-8 py-4 border border-gray-200 dark:border-white/10 text-gray-800 dark:text-gray-200 font-semibold text-sm hover:border-gray-400 dark:hover:border-white/25 hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors"
            >
              Jelajahi produk
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- Stats row -->
      <div class="grid grid-cols-3 border-t border-gray-100 dark:border-white/[0.06]">
        <div class="py-7 pr-6 border-r border-gray-100 dark:border-white/[0.06]">
          <div class="text-3xl lg:text-5xl font-black text-gray-900 dark:text-white">
            500<span class="text-indigo-500">+</span>
          </div>
          <div class="mt-1 text-sm text-gray-500 dark:text-gray-400">Pengguna Aktif</div>
        </div>
        <div class="py-7 px-6 border-r border-gray-100 dark:border-white/[0.06]">
          <div class="text-3xl lg:text-5xl font-black text-gray-900 dark:text-white">
            2K<span class="text-indigo-500">+</span>
          </div>
          <div class="mt-1 text-sm text-gray-500 dark:text-gray-400">Transaksi Sukses</div>
        </div>
        <div class="py-7 pl-6">
          <div class="text-3xl lg:text-5xl font-black text-gray-900 dark:text-white">
            50K<span class="text-indigo-500">+</span>
          </div>
          <div class="mt-1 text-sm text-gray-500 dark:text-gray-400">Pengunjung per minggu</div>
        </div>
      </div>

    </div>

    <!-- Marquee ticker -->
    <div class="marquee border-t border-b border-gray-100 dark:border-white/[0.06] py-3.5 overflow-hidden bg-gray-50/60 dark:bg-white/[0.015]" aria-hidden="true">
      <div class="marquee-track flex items-center">
        <div class="marquee-content flex items-center shrink-0">
          <span
            v-for="(item, i) in marqueeItems"
            :key="i"
            class="inline-flex items-center gap-5 px-5 text-xs font-bold text-gray-400 dark:text-gray-600 whitespace-nowrap"
          >
            {{ item }}
            <span class="text-indigo-500/70 text-sm" aria-hidden="true">✦</span>
          </span>
        </div>
        <div class="marquee-content flex items-center shrink-0" aria-hidden="true">
          <span
            v-for="(item, i) in marqueeItems"
            :key="`dup-${i}`"
            class="inline-flex items-center gap-5 px-5 text-xs font-bold text-gray-400 dark:text-gray-600 whitespace-nowrap"
          >
            {{ item }}
            <span class="text-indigo-500/70 text-sm" aria-hidden="true">✦</span>
          </span>
        </div>
      </div>
    </div>

  </section>
</template>

<style scoped>
/* Masuk halus tanpa bergantung pada timer JS: konten tetap tampil walau animasi dimatikan. */
.hero-in {
  animation: hero-in 0.7s ease both;
}
@keyframes hero-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
/* Ticker berhenti saat disorot. */
.marquee:hover .marquee-track {
  animation-play-state: paused;
}

.marquee-track {
  width: max-content;
  animation: marquee 30s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .hero-in,
  .marquee-track {
    animation: none;
  }
}

@keyframes marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
</style>
