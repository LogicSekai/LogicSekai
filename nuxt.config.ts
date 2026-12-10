import tailwindcss from "@tailwindcss/vite"
import { resolve } from "path"

// Token verifikasi Google Search Console & Bing Webmaster Tools.
// Isi langsung di sini (dari menu "HTML tag" masing-masing) atau lewat env saat build.
const GOOGLE_SITE_VERIFICATION = process.env.NUXT_PUBLIC_GOOGLE_SITE_VERIFICATION || ''
const BING_SITE_VERIFICATION = process.env.NUXT_PUBLIC_BING_SITE_VERIFICATION || ''

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,
  css: ['@/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      titleTemplate: '%s',
      title: 'Logic Sekai — Marketplace & Belajar untuk Kreator Digital Indonesia',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Logic Sekai adalah platform marketplace dan e-learning yang memberdayakan kreator digital Indonesia untuk menjual produk dengan payment gateway sendiri.' },
        { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
        { name: 'theme-color', content: '#0F172A' },
        { name: 'format-detection', content: 'telephone=no' },
        { name: 'author', content: 'Logic Sekai' },
        // Open Graph (default fallback — diperkaya per halaman & oleh prerender bot)
        { property: 'og:site_name', content: 'Logic Sekai' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'id_ID' },
        { property: 'og:title', content: 'Logic Sekai — Marketplace & Belajar untuk Kreator Digital Indonesia' },
        { property: 'og:description', content: 'Platform marketplace dan e-learning untuk kreator digital Indonesia.' },
        { property: 'og:image', content: 'https://logicsekai.com/img/og-banner.jpg' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Logic Sekai' },
        // Twitter / X
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Logic Sekai — Marketplace & Belajar untuk Kreator Digital Indonesia' },
        { name: 'twitter:description', content: 'Platform marketplace dan e-learning untuk kreator digital Indonesia.' },
        { name: 'twitter:image', content: 'https://logicsekai.com/img/og-banner.jpg' },
        // Verifikasi kepemilikan situs (harus ada di HTML beranda yang dilayani ke semua user-agent)
        ...(GOOGLE_SITE_VERIFICATION ? [{ name: 'google-site-verification', content: GOOGLE_SITE_VERIFICATION }] : []),
        ...(BING_SITE_VERIFICATION ? [{ name: 'msvalidate.01', content: BING_SITE_VERIFICATION }] : []),
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
      script: [
        {
          innerHTML: `
            // Prevent FOUC (Flash of Unstyled Content) for dark mode
            (function() {
              const stored = localStorage.getItem('darkMode');
              const shouldBeDark = stored !== null ? JSON.parse(stored) : false;
              
              if (shouldBeDark) {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            })();
          `,
          type: 'text/javascript'
        }
      ]
    }
  },

  vite: {
    plugins: [
      tailwindcss(),
    ],
    server: {
      allowedHosts: ['logicsekai.com', 'playground.logicsekai.com'],
    },
    esbuild: {
      // Strip all console.* calls and debugger statements in production build
      drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : undefined,
    },
  },

  modules: ['shadcn-nuxt'],
  shadcn: {
    prefix: '',
    componentDir: './app/components/ui',
  },

  // Kebijakan privasi OmoRide pindah ke artikel (seperti OmoVibe). Tautan lama (aplikasi yang sudah
  // terpasang, Play Console) tetap berfungsi lewat pengalihan permanen.
  routeRules: {
    '/omo/privasi': { redirect: { to: '/artikel/kebijakan-privasi-omoride', statusCode: 301 } },
  },
  nitro: {
    preset: process.env.NODE_ENV === 'production' ? 'cloudflare-pages' : undefined,
    // Entry Pages kustom: = entry bawaan cloudflare-pages + gerbang WebSocket konvoi OmoRide
    // (upgrade diteruskan ke Durable Object ConvoyRoom sebelum masuk Nitro).
    ...(process.env.NODE_ENV === 'production' ? { entry: resolve('./server/omoride/entry.cloudflare-pages.ts') } : {}),
    experimental: {
      wasm: true
    },
    esbuild: {
      // Strip all console.* calls and debugger statements from server-side code in production
      options: {
        drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : undefined,
      },
    },
    // Replace Node.js-only packages with stubs in production (Cloudflare Workers)
    // These code paths are never reached in production (guarded by NODE_ENV checks)
    alias: process.env.NODE_ENV === 'production' ? {
      'better-sqlite3': resolve('./server/utils/stubs/better-sqlite3.ts'),
      'drizzle-orm/better-sqlite3': resolve('./server/utils/stubs/drizzle-better-sqlite3.ts'),
    } : {},
  },

  runtimeConfig: {
    // Wajib diset via env (min. 16 karakter); kosong = endpoint setup superadmin nonaktif
    superadminSetupSecret: process.env.SUPERADMIN_SETUP_SECRET || '',
    // Email transaksional (kode verifikasi) via Resend — domain terverifikasi: support.logicsekai.com.
    // Di Cloudflare Pages cukup isi secret NUXT_RESEND_API_KEY; NUXT_EMAIL_FROM opsional.
    resendApiKey: process.env.NUXT_RESEND_API_KEY || '',
    // Langganan OmoRide: '1' = batas paket diberlakukan. Kosong = semua pengguna memakai batas lama
    // (dipakai sampai pembayaran dibuka). Lihat server/omoride/plans.ts.
    omoridePlansEnforced: process.env.NUXT_OMORIDE_PLANS_ENFORCED || '',
    // '1' = pembayaran langganan OmoRide dibuka untuk umum (sebelum itu hanya admin, uji sandbox).
    omoridePaymentsOpen: process.env.NUXT_OMORIDE_PAYMENTS_OPEN || '',
    emailFrom: process.env.NUXT_EMAIL_FROM || 'Logic Sekai <noreply@support.logicsekai.com>',
    cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    cloudflareDatabaseId: process.env.CLOUDFLARE_DATABASE_ID,
    cloudflareApiToken: process.env.CLOUDFLARE_API_TOKEN,
    // Midtrans — platform-level donation account
    midtransServerKey: process.env.MIDTRANS_SERVER_KEY || '',
    midtransMode: (process.env.MIDTRANS_MODE || 'sandbox') as 'sandbox' | 'live',
    public: {
      baseUrl: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
      midtransClientKey: process.env.MIDTRANS_CLIENT_KEY || '',
      midtransMode: process.env.MIDTRANS_MODE || 'sandbox',
      // Cloudflare Web Analytics (opsional) — set via NUXT_PUBLIC_CF_BEACON_TOKEN
      cfBeaconToken: process.env.NUXT_PUBLIC_CF_BEACON_TOKEN || '',
      googleSiteVerification: GOOGLE_SITE_VERIFICATION,
      bingSiteVerification: BING_SITE_VERIFICATION,
    }
  }
})