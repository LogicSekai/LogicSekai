<template>
    <div class="min-h-screen bg-white dark:bg-[#030308] flex">

        <!-- Left: Branding panel (desktop) -->
        <div class="hidden lg:flex flex-col justify-between w-[45%] bg-[#030308] p-12 border-r border-white/6">
            <NuxtLink to="/">
                <img src="/img/logic_sekai.svg" alt="Logic Sekai" class="h-7 filter brightness-0 invert" />
            </NuxtLink>
            <div>
                <p class="font-mono text-xs tracking-[0.2em] uppercase text-indigo-400 mb-6">// LOGIC SEKAI</p>
                <h2 class="text-4xl xl:text-5xl font-black uppercase tracking-tight text-white leading-tight mb-6">
                    Kembali<br/>ke Akunmu<br/>dengan Aman.
                </h2>
                <p class="text-sm text-white/40 leading-relaxed max-w-xs">
                    Kami kirim tautan sekali pakai ke email kamu untuk membuat sandi baru.
                </p>
            </div>
            <p class="font-mono text-xs text-white/20 tracking-widest">&copy; {{ new Date().getFullYear() }} LOGIC SEKAI</p>
        </div>

        <!-- Right: Form panel -->
        <div class="flex-1 flex flex-col justify-center px-8 py-12 sm:px-12 lg:px-16 xl:px-24">

            <!-- Mobile logo -->
            <div class="lg:hidden mb-10">
                <NuxtLink to="/">
                    <img src="/img/logic_sekai.svg" alt="Logic Sekai" class="h-7 dark:filter dark:brightness-0 dark:invert" />
                </NuxtLink>
            </div>

            <div class="max-w-sm w-full mx-auto lg:mx-0">
                <p class="font-mono text-xs tracking-[0.2em] uppercase text-indigo-600 mb-3">// LUPA SANDI</p>
                <h1 class="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white mb-3">
                    Atur Ulang Sandi
                </h1>
                <p class="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-8">
                    Masukkan email akunmu. Bila terdaftar, kami kirim tautan untuk membuat sandi baru.
                </p>

                <div v-if="sent" class="space-y-6">
                    <div class="flex items-start gap-2 border-l-2 border-green-500 pl-3 py-1.5 bg-green-50 dark:bg-green-900/10" role="status">
                        <span class="font-mono text-xs text-green-600 dark:text-green-400">{{ sent }}</span>
                    </div>
                    <p class="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        Tautan berlaku 45 menit dan hanya bisa dipakai sekali. Belum menerima email dalam beberapa menit?
                        <button
                            type="button"
                            class="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                            @click="sent = ''"
                        >Kirim ulang</button>
                    </p>
                </div>

                <form v-else @submit="onSubmit" class="space-y-5">
                    <FormField v-slot="{ componentField }" name="email">
                        <FormItem>
                            <FormLabel class="font-mono text-xs tracking-widest uppercase text-gray-500 dark:text-gray-400">Email</FormLabel>
                            <FormControl>
                                <Input
                                    type="email"
                                    autocomplete="email"
                                    placeholder="nama@email.com"
                                    v-bind="componentField"
                                    class="rounded-none border-gray-200 dark:border-white/10 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-300 dark:placeholder:text-white/20 focus-visible:ring-0 focus-visible:border-indigo-500 dark:focus-visible:border-indigo-400 transition-colors"
                                />
                            </FormControl>
                            <FormMessage class="text-left font-mono text-xs" />
                        </FormItem>
                    </FormField>

                    <div v-if="error" class="flex items-start gap-2 border-l-2 border-red-500 pl-3 py-1.5 bg-red-50 dark:bg-red-900/10" role="alert">
                        <span class="font-mono text-xs text-red-600 dark:text-red-400">{{ error }}</span>
                    </div>

                    <button
                        type="submit"
                        :disabled="isSubmitting"
                        class="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs tracking-[0.15em] uppercase transition-colors flex items-center justify-center gap-2"
                    >
                        <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
                        {{ isSubmitting ? 'Mengirim...' : 'Kirim Tautan Reset' }}
                    </button>
                </form>

                <div class="mt-6 flex items-center gap-4">
                    <div class="flex-1 h-px bg-gray-100 dark:bg-white/6"></div>
                    <span class="font-mono text-[10px] text-gray-300 dark:text-white/20 uppercase tracking-widest">atau</span>
                    <div class="flex-1 h-px bg-gray-100 dark:bg-white/6"></div>
                </div>

                <p class="mt-6 text-xs text-gray-400 dark:text-gray-500 text-center">
                    Sudah ingat sandinya?
                    <NuxtLink to="/auth/login" class="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
                        Kembali masuk
                    </NuxtLink>
                </p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-vue-next'

definePageMeta({
    title: 'Lupa Sandi - Logic Sekai',
    description: 'Atur ulang sandi akun Logic Sekai',
    layout: false
})

useHead({ meta: [{ name: 'robots', content: 'noindex' }] })

const form = useForm({
    validationSchema: toTypedSchema(z.object({
        email: z.string().min(1, 'Email harus diisi').email('Email tidak valid'),
    })),
})

const isSubmitting = ref(false)
const error = ref('')
const sent = ref('')

const onSubmit = form.handleSubmit(async (values) => {
    isSubmitting.value = true
    error.value = ''
    try {
        const res = await $fetch<{ message: string }>('/api/auth/forgot-password', {
            method: 'POST',
            body: { email: values.email },
        })
        sent.value = res.message
    } catch (e: any) {
        error.value = e?.statusCode === 429
            ? 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.'
            : (e?.data?.statusMessage || e?.statusMessage || 'Terjadi kesalahan, coba lagi.')
    } finally {
        isSubmitting.value = false
    }
})
</script>
