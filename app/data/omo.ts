import type { Component } from 'vue'
import { Car, Globe, AudioWaveform, Navigation, Sparkles } from 'lucide-vue-next'
import type { OmoReleaseState } from '~/composables/useGithubReleases'

/**
 * Data Omo Ecosystem — satu sumber untuk /omo dan halaman detail tiap aplikasi.
 * Ubah teks, status, lisensi, atau link di sini; halaman akan ikut berubah.
 */

export type OmoStatus = 'RILIS' | 'TERSEDIA' | 'BETA' | 'DALAM PENGEMBANGAN' | 'SEGERA HADIR'

export interface OmoLicense {
  /** Nama singkat yang tampil di badge, mis. "AGPL-3.0-or-later" */
  name: string
  /** Keterangan satu kalimat di bawah nama lisensi */
  note: string
  /** Link teks lisensi lengkap (null = belum ada) */
  url: string | null
  /** Sudah ditetapkan (false = ditentukan saat rilis publik) */
  final: boolean
}

export interface OmoApp {
  slug: string
  name: string
  tagline: string
  description: string
  /**
   * Status cadangan, dipakai selama GitHub sedang diperiksa atau tidak bisa dihubungi.
   * Status sebenarnya dihitung otomatis dari GitHub oleh resolveOmoStatus().
   */
  status: OmoStatus
  /** Ikon cadangan (lucide) bila aplikasi belum punya ikon gambar */
  icon: Component
  /** Ikon asli aplikasi (SVG di /public), sama dengan ikon launcher di HP */
  iconSrc: string | null
  /** Halaman detail /omo/<slug> sudah ada? */
  hasDetail: boolean
  /** Halaman Google Play (null = tidak di Play; status dan unduhan diambil dari GitHub) */
  playUrl: string | null
  /** Repo GitHub aplikasi untuk tombol (null = pakai githubRepo bila repo sudah ada) */
  repo: string | null
  /** "owner/name" yang diperiksa di GitHub: status rilis, versi, dan jumlah unduhan */
  githubRepo: string | null
  license: OmoLicense
  tags: string[]
}

export const OMO_GITHUB_ORG = 'https://github.com/LogicSekai'
export const OMO_SPONSOR_URL = 'https://github.com/sponsors/LogicSekai'
export const OMO_KOFI_URL = 'https://ko-fi.com/logicsekai'
export const OMO_TRAKTEER_URL = 'https://trakteer.id/kwaii'
export const OMO_CONTACT_EMAIL = 'logicsekai@gmail.com'

const LICENSE_PROPRIETARY: OmoLicense = {
  name: 'Hak cipta Logic Sekai',
  note: 'Gratis di Google Play. Kode sumber tidak dibuka.',
  url: null,
  final: true,
}

export const omoApps: OmoApp[] = [
  {
    slug: 'omoride',
    name: 'OmoRide',
    tagline: 'Dasbor berkendara untuk motor listrik OMO',
    description:
      'Layar motor OMO jadi tampilan berkendara milikmu sendiri: peta dan navigasi, musik, cuaca, pesan masuk, konvoi, dan catatan perjalanan. Terhubung dari HP lewat Wi-Fi Direct dan dikendalikan dengan joystick setang.',
    status: 'TERSEDIA',
    icon: Navigation,
    iconSrc: '/img/omo/omoride-icon.svg',
    hasDetail: true,
    playUrl: 'https://play.google.com/store/apps/details?id=com.logicsekai.omoride',
    repo: null,
    githubRepo: null,
    license: { ...LICENSE_PROPRIETARY, note: 'Gratis di Google Play, dengan langganan Plus opsional. Kode sumber tidak dibuka.' },
    tags: ['NAVIGASI', 'KONVOI', 'WI-FI DIRECT'],
  },
  {
    slug: 'omovibe',
    name: 'OmoVibe',
    tagline: 'Soundboard dengan pad atau tombol Bluetooth',
    description:
      'Tekan tombol, efek suara langsung diputar. Pakai pad di layar atau perangkat tombol Bluetooth, dengan suara bawaan atau file audio sendiri. Tanpa iklan, akun, dan akses internet.',
    status: 'TERSEDIA',
    icon: AudioWaveform,
    iconSrc: '/img/omo/omovibe-icon.svg',
    hasDetail: true,
    playUrl: 'https://play.google.com/store/apps/details?id=com.logicsekai.omovibe',
    repo: null,
    githubRepo: null,
    license: LICENSE_PROPRIETARY,
    tags: ['AUDIO', 'SOUNDBOARD', 'BLUETOOTH'],
  },
  {
    slug: 'omoauto',
    name: 'OmoAuto',
    tagline: 'Android Auto di layar motor OMOWAY',
    description:
      'OmoAuto menjadi head unit Android Auto virtual di HP, lalu mengirim tampilannya ke layar motor OMOWAY lewat Wi-Fi Direct: navigasi, musik, dan aplikasi Android Auto langsung di dashboard.',
    status: 'DALAM PENGEMBANGAN',
    icon: Car,
    iconSrc: '/img/omo/omoauto-icon.svg',
    hasDetail: true,
    playUrl: null,
    repo: 'https://github.com/LogicSekai/OmoAuto',
    githubRepo: 'LogicSekai/OmoAuto',
    license: {
      name: 'AGPL-3.0-or-later',
      note: 'Lisensi ganda: AGPL dengan kewajiban kredit, atau lisensi komersial lewat GitHub Sponsors.',
      url: 'https://github.com/LogicSekai/OmoAuto/blob/main/LICENSE',
      final: true,
    },
    tags: ['ANDROID AUTO', 'WI-FI DIRECT', 'OPEN SOURCE'],
  },
  {
    slug: 'omoweb',
    name: 'OmoWeb',
    tagline: 'YouTube & web di layar motor',
    description:
      'Browser ringan yang muncul di peluncur Android Auto. Saat OmoAuto berjalan, OmoWeb tampil di layar motor dan bisa dikendalikan dari layar Kontrol OmoAuto (layar penuh, ultrawide, tombol media).',
    status: 'DALAM PENGEMBANGAN',
    icon: Globe,
    iconSrc: '/img/omo/omoweb-icon.svg',
    hasDetail: true,
    playUrl: null,
    repo: 'https://github.com/LogicSekai/OmoWeb',
    githubRepo: 'LogicSekai/OmoWeb',
    license: {
      name: 'AGPL-3.0-or-later',
      note: 'Lisensi ganda: AGPL dengan kewajiban kredit, atau lisensi komersial lewat GitHub Sponsors.',
      url: 'https://github.com/LogicSekai/OmoWeb/blob/main/LICENSE',
      final: true,
    },
    tags: ['BROWSER', 'YOUTUBE', 'OPEN SOURCE'],
  },
  {
    slug: 'omoz',
    name: 'OmoZ',
    tagline: 'Suara mesin untuk kendaraan listrik',
    description:
      'Kendaraan listrik hampir tanpa suara. OmoZ memutar suara mesin sintetis (jet, kereta cepat, atau mesin piston) lewat pengeras suara kendaraan, mengikuti kecepatan GPS, tetap jalan di latar belakang, dan bisa menyala otomatis lewat Bluetooth.',
    status: 'DALAM PENGEMBANGAN',
    icon: Sparkles,
    iconSrc: '/img/omo/omoz-icon.svg',
    hasDetail: true,
    playUrl: null,
    repo: 'https://github.com/LogicSekai/OmoZ',
    githubRepo: 'LogicSekai/OmoZ',
    license: {
      name: 'AGPL-3.0-or-later',
      note: 'Lisensi ganda: AGPL dengan kewajiban kredit, atau lisensi komersial lewat GitHub Sponsors.',
      url: 'https://github.com/LogicSekai/OmoZ/blob/main/LICENSE',
      final: true,
    },
    tags: ['SUARA MESIN', 'GPS', 'BLUETOOTH', 'OPEN SOURCE'],
  },
]

export function getOmoApp(slug: string): OmoApp | undefined {
  return omoApps.find((a) => a.slug === slug)
}

export interface OmoResolvedStatus {
  key: OmoStatus
  /** Teks badge, mis. "RILIS v0.3.1" */
  label: string
  /** Link repo bila repo sudah publik, null bila belum */
  repoUrl: string | null
}

/**
 * Aplikasi dengan playUrl selalu "DI GOOGLE PLAY". Selain itu, status otomatis dari GitHub:
 * - sudah ada rilis            → "RILIS v<versi>"
 * - repo ada, belum ada rilis  → "DALAM PENGEMBANGAN"
 * - repo tidak ditemukan       → "SEGERA HADIR"
 * Selama memeriksa atau saat GitHub tidak bisa dihubungi, dipakai status cadangan di data.
 */
export function resolveOmoStatus(app: OmoApp, rel?: OmoReleaseState): OmoResolvedStatus {
  if (app.playUrl) return { key: 'TERSEDIA', label: 'DI GOOGLE PLAY', repoUrl: null }
  const ghUrl = app.githubRepo ? `https://github.com/${app.githubRepo}` : null
  if (!app.githubRepo || !rel || rel.notFound) {
    return { key: 'SEGERA HADIR', label: 'SEGERA HADIR', repoUrl: null }
  }
  if (rel.loading || rel.error) {
    return { key: app.status, label: app.status, repoUrl: app.repo }
  }
  if (rel.latest) {
    return { key: 'RILIS', label: `RILIS v${rel.latest.version}`, repoUrl: app.repo ?? ghUrl }
  }
  return { key: 'DALAM PENGEMBANGAN', label: 'DALAM PENGEMBANGAN', repoUrl: app.repo ?? ghUrl }
}

export const omoStatusClass: Record<OmoStatus, string> = {
  'RILIS': 'text-[#1E9A4B] dark:text-[#2DBE60] border-[#2DBE60]/30 bg-[#2DBE60]/5',
  'TERSEDIA': 'text-[#1E9A4B] dark:text-[#2DBE60] border-[#2DBE60]/30 bg-[#2DBE60]/5',
  'BETA': 'text-[#B87400] dark:text-[#FFB020] border-[#FFB020]/40 bg-[#FFB020]/5',
  'DALAM PENGEMBANGAN': 'text-[#EC6436] dark:text-[#FF7A4F] border-[#FF7A4F]/30 bg-[#FF7A4F]/5',
  'SEGERA HADIR': 'text-gray-500 dark:text-gray-400 border-gray-300 dark:border-white/10 bg-gray-50 dark:bg-white/3',
}
