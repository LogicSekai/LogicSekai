<template>
  <OmoPlayAppDetail
    :app="app"
    intro="OmoVibe mengubah HP menjadi soundboard: tekan tombol, efek suara langsung diputar. Mainkan lewat pad di layar, atau sambungkan perangkat tombol OmoVibe lewat Bluetooth dan mainkan tanpa melihat HP."
    price-note="Gratis untuk Android 8.0 ke atas. Tanpa iklan, tanpa akun, dan tanpa akses internet."
    privacy-url="/artikel/kebijakan-privasi-omovibe"
    :screenshots="screenshots"
    :features="features"
    :steps="steps"
    :specs="specs"
    :faqs="faqs"
  />
</template>

<script setup lang="ts">
import { Bluetooth, FileAudio, Grid3x3, Layers, Moon, SlidersHorizontal } from 'lucide-vue-next'
import OmoPlayAppDetail from '~/components/omo/PlayAppDetail.vue'
import { getOmoApp } from '~/data/omo'

const app = getOmoApp('omovibe')!

const screenshots = [
  { src: '/img/omo/omovibe-1.webp', alt: 'OmoVibe: panel pad dengan sembilan tombol suara' },
  { src: '/img/omo/omovibe-2.webp', alt: 'OmoVibe: pad di layar HP dengan pilihan profile Drum, Efek, dan Nada' },
]

const features = [
  { icon: Grid3x3, title: 'Pad di layar', desc: 'Buat pad dengan 1 sampai 32 tombol. Suara dipicu saat jari menyentuh, dan beberapa tombol bisa berbunyi bersamaan.' },
  { icon: Bluetooth, title: 'Tombol Bluetooth', desc: 'Sambungkan satu atau beberapa perangkat tombol OmoVibe. Tersambung kembali otomatis saat perangkat dinyalakan.' },
  { icon: FileAudio, title: 'Suara sendiri', desc: 'Impor MP3, M4A, OGG, FLAC, atau WAV, lalu potong bagian yang ingin diputar. Ada juga 14 suara bawaan.' },
  { icon: Layers, title: 'Profile', desc: 'Simpan beberapa set suara dan ganti langsung dari tombol perangkat, tanpa melihat layar.' },
  { icon: SlidersHorizontal, title: 'Atur tiap tombol', desc: 'Pilih sekali putar atau berulang selama ditahan, dengan volume sendiri untuk setiap tombol.' },
  { icon: Moon, title: 'Jalan di latar belakang', desc: 'Aktifkan agar soundboard tetap bunyi saat layar terkunci.' },
]

const steps = [
  { title: 'Pasang dari Google Play', desc: 'Buka OmoVibe di Google Play, lalu ketuk Instal.' },
  { title: 'Buat pad atau sambungkan tombol', desc: 'Mulai dengan pad di layar, atau pasangkan perangkat tombol OmoVibe lewat Bluetooth.' },
  { title: 'Pilih suara', desc: 'Isi setiap tombol dengan suara bawaan atau file audio dari HP.' },
]

const specs = [
  { label: 'Unduh di', value: 'Google Play' },
  { label: 'Android', value: '8.0 ke atas' },
  { label: 'Harga', value: 'Gratis, tanpa iklan' },
  { label: 'Internet', value: 'Tidak diperlukan' },
  { label: 'Lisensi', value: 'Hak cipta Logic Sekai' },
]

const faqs = [
  { q: 'Apakah harus punya perangkat tombol Bluetooth?', a: 'Tidak. Perangkat tombol bersifat opsional; semua suara bisa dimainkan lewat pad di layar.' },
  { q: 'Kenapa suara terlambat di speaker motor atau mobil?', a: 'Sebagian speaker Bluetooth, terutama audio bawaan motor dan mobil, menahan suara sekitar 1–2 detik sebelum diputar. Untuk respons tercepat, gunakan speaker HP, earphone kabel, atau speaker Bluetooth biasa.' },
  { q: 'Apakah file suara dikirim ke internet?', a: 'Tidak. OmoVibe tidak memakai akses internet. Pengaturan dan file suara tersimpan hanya di HP.' },
]

const title = 'OmoVibe — Soundboard untuk Android | Omo Ecosystem'
const description = 'OmoVibe: soundboard Android dengan pad di layar atau tombol Bluetooth, memakai suaramu sendiri. Gratis di Google Play, tanpa iklan, tanpa akun, dan tanpa akses internet.'

useHead({
  title,
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: 'https://logicsekai.com/omo/omovibe' },
  ],
  link: [{ rel: 'canonical', href: 'https://logicsekai.com/omo/omovibe' }],
})
</script>
