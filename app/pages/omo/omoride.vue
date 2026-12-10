<template>
  <OmoPlayAppDetail
    :app="app"
    intro="OmoRide mengubah layar motor listrik OMO menjadi tampilan berkendara milikmu sendiri, dikirim langsung dari HP lewat Wi-Fi Direct. Peta, musik, cuaca, dan pesan masuk tampil di layar motor dan bisa dikendalikan dengan joystick setang."
    price-note="Gratis untuk Android 8.0 ke atas. Langganan OmoRide Plus bersifat opsional."
    privacy-url="/artikel/kebijakan-privasi-omoride"
    portrait
    :screenshots="screenshots"
    :features="features"
    :steps="steps"
    :specs="specs"
    :faqs="faqs"
  />
</template>

<script setup lang="ts">
import { Map, Music, Navigation, Route, ShieldCheck, Users } from 'lucide-vue-next'
import OmoPlayAppDetail from '~/components/omo/PlayAppDetail.vue'
import { getOmoApp } from '~/data/omo'

const app = getOmoApp('omoride')!

const screenshots = [
  { src: '/img/omo/omoride-1.webp', alt: 'Dasbor OmoRide di layar motor: cuaca, musik, dan peta' },
  { src: '/img/omo/omoride-2.webp', alt: 'Pratinjau tampilan layar motor di aplikasi OmoRide' },
  { src: '/img/omo/omoride-3.webp', alt: 'Layar konvoi OmoRide untuk bergabung atau membuat rombongan' },
  { src: '/img/omo/omoride-4.webp', alt: 'Ringkasan baterai dan biaya listrik di OmoRide' },
]

const features = [
  { icon: Map, title: 'Dasbor di layar motor', desc: 'Peta OpenStreetMap, jam, cuaca, prakiraan hujan, dan waktu sholat dalam satu tampilan.' },
  { icon: Navigation, title: 'Navigasi', desc: 'Panduan belokan dengan suara ke helm, rute khusus motor, dan petunjuk belokan dari Google Maps.' },
  { icon: Music, title: 'Musik & pesan', desc: 'Kontrol lagu yang sedang diputar, lihat pesan dan panggilan masuk, lalu balas singkat dengan joystick.' },
  { icon: Users, title: 'Konvoi & laporan jalan', desc: 'Posisi rombongan tampil di peta, lengkap dengan pesan cepat. Lihat juga laporan macet, lubang, dan banjir dari pengendara lain.' },
  { icon: Route, title: 'Catatan perjalanan', desc: 'Jarak, durasi, dan perkiraan biaya listrik tercatat otomatis. Putar ulang 3D atau ekspor ke PDF, CSV, dan GPX.' },
  { icon: ShieldCheck, title: 'Keselamatan', desc: 'Peringatan hujan di sepanjang rute, gempa BMKG, dan deteksi jatuh opsional. Fitur keselamatan selalu gratis.' },
]

const steps = [
  { title: 'Pasang dari Google Play', desc: 'Buka OmoRide di Google Play, lalu ketuk Instal.' },
  { title: 'Nyalakan motor', desc: 'Pastikan aplikasi OMOWAY dan OmoAuto tidak sedang memakai layar motor.' },
  { title: 'Cari layar motor', desc: 'Di OmoRide, ketuk "Cari layar motor" dan pilih layarnya.' },
  { title: 'Atur sebelum berangkat', desc: 'Susun tampilan lewat pratinjau di HP, atau bagikan rute dari Google Maps ke OmoRide.' },
]

const specs = [
  { label: 'Unduh di', value: 'Google Play' },
  { label: 'Android', value: '8.0 ke atas' },
  { label: 'Koneksi', value: 'Wi-Fi Direct' },
  { label: 'Harga', value: 'Gratis, Plus opsional' },
  { label: 'Lisensi', value: 'Hak cipta Logic Sekai' },
]

const faqs = [
  { q: 'Apakah OmoRide aplikasi resmi OMOWAY?', a: 'Bukan. OmoRide adalah aplikasi independen buatan Logic Sekai dan tidak berafiliasi dengan OMOWAY.' },
  { q: 'Apakah OmoRide berbayar?', a: 'OmoRide gratis. OmoRide Plus adalah langganan opsional untuk konvoi lebih besar, video perjalanan 1080p, dan cadangan cloud. Fitur keselamatan selalu gratis.' },
  { q: 'Apa bedanya dengan OmoAuto?', a: 'OmoAuto menampilkan Android Auto di layar motor. OmoRide punya dasbor sendiri yang dibuat untuk berkendara, tanpa Android Auto. Layar motor hanya bisa dipakai satu aplikasi dalam satu waktu.' },
  { q: 'Bagaimana cara menghapus akun dan data?', a: 'Buka logicsekai.com/omo/hapus-akun dan ikuti petunjuk di sana.' },
]

const title = 'OmoRide — Dasbor untuk Motor Listrik OMO | Omo Ecosystem'
const description = 'OmoRide: peta, navigasi, musik, cuaca, dan konvoi di layar motor listrik OMO lewat Wi-Fi Direct. Gratis di Google Play. Aplikasi independen Logic Sekai, tidak berafiliasi dengan OMOWAY.'

useHead({
  title,
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: 'https://logicsekai.com/omo/omoride' },
  ],
  link: [{ rel: 'canonical', href: 'https://logicsekai.com/omo/omoride' }],
})
</script>
