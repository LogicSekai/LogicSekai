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
                    Sandi Baru,<br/>Akun<br/>Tetap Aman.
                </h2>
                <p class="text-sm text-white/40 leading-relaxed max-w-xs">
                    Setelah sandi diganti, semua perangkat yang masih masuk akan dikeluarkan.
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
                <p class="font-mono text-xs tracking-[0.2em] uppercase text-indigo-600 mb-3">// RESET SANDI</p>
                <h1 class="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white mb-8">
                    Buat Sandi Baru
                </h1>

                <!-- Memeriksa tautan -->
                <div v-if="state === 'checking'" class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Loader2 class="w-4 h-4 animate-spin" /> Memeriksa tautan...
                </div>

                <!-- Tautan tidak valid / kedaluwarsa -->
                <div v-else-if="state === 'invalid'" class="space-y-6">
                    <div class="flex items-start gap-2 border-l-2 border-red-500 pl-3 py-1.5 bg-red-50 dark:bg-red-900/10" role="alert">
                        <span class="font-mono text-xs text-red-600 dark:text-red-400">{{ invalidMessage }}</span>
                    </div>
                    <NuxtLink
                        to="/auth/lupa-sandi"
                        class="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs tracking-[0.15em] uppercase transition-colors flex items-center justify-center"
                    >
                        Minta Tautan Baru
                    </NuxtLink>
                </div>

                <!-- Berhasil -->
                <div v-else-if="state === 'done'" class="space-y-6">
                    <div class="flex items-start gap-2 border-l-2 border-green-500 pl-3 py-1.5 bg-green-50 dark:bg-green-900/10" role="status">
                        <span class="font-mono text-xs text-green-600 dark:text-green-400">{{ doneMessage }}</span>
                    </div>
                    <NuxtLink
                        to="/auth/login"
                        class="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs tracking-[0.15em] uppercase transition-colors flex items-center justify-center"
                    >
                        Masuk Sekarang
                    </NuxtLink>
                </div>

                <!-- Form sandi baru -->
                <form v-else @submit="onSubmit" class="space-y-5">
                    <FormField v-slot="{ componentField }" name="password">
                        <FormItem>
                            <FormLabel class="font-mono text-xs tracking-widest uppercase text-gray-500 dark:text-gray-400">Sandi baru</FormLabel>
                            <FormControl>
                                <Input
                                    type="password"
                                    autocomplete="new-password"
                                    placeholder="••••••••"
                                    v-bind="componentField"
                                    class="rounded-none border-gray-200 dark:border-white/10 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-300 dark:placeholder:text-white/20 focus-visible:ring-0 focus-visible:border-indigo-500 dark:focus-visible:border-indigo-400 transition-colors"
                                />
                            </FormControl>
                            <FormMessage class="text-left font-mono text-xs" />
                        </FormItem>
                    </FormField>

                    <FormField v-slot="{ componentField }" name="confirmPassword">
                        <FormItem>
                            <FormLabel class="font-mono text-xs tracking-widest uppercase text-gray-500 dark:text-gray-400">Konfirmasi sandi baru</FormLabel>
                            <FormControl>
                                <Input
                                    type="password"
                                    autocomplete="new-password"
                                    placeholder="••••••••"
                                    v-bind="componentField"
                                    class="rounded-none border-gray-200 dark:border-white/10 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-300 dark:placeholder:text-white/20 focus-visible:ring-0 focus-visible:border-indigo-500 dark:focus-visible:border-indigo-400 transition-colors"
                                />
                            </FormControl>
                            <FormMessage class="text-left font-mono text-xs" />
                        </FormItem>
                    </FormField>

                    <p class="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                        Minimal 8 karakter, berisi huruf kecil, huruf besar, dan angka.
                    </p>

                    <div v-if="error" class="flex items-start gap-2 border-l-2 border-red-500 pl-3 py-1.5 bg-red-50 dark:bg-red-900/10" role="alert">
                        <span class="font-mono text-xs text-red-600 dark:text-red-400">{{ error }}</span>
                    </div>

                    <button
                        type="submit"
                        :disabled="isSubmitting"
                        class="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs tracking-[0.15em] uppercase transition-colors flex items-center justify-center gap-2"
                    >
                        <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
                        {{ isSubmitting ? 'Menyimpan...' : 'Simpan Sandi Baru' }}
                    </button>
                </form>

                <p class="mt-8 text-xs text-gray-400 dark:text-gray-500 text-center">
                    <NuxtLink to="/auth/login" class="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
                        Kembali ke halaman masuk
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
import { isValidResetTokenFormat, validateNewPassword } from '~/lib/password-reset'

definePageMeta({
    title: 'Reset Sandi - Logic Sekai',
    description: 'Buat sandi baru untuk akun Logic Sekai',
    layout: false
})

// Token ada di URL: jangan bocor lewat Referer & jangan diindeks
useHead({
    meta: [
        { name: 'referrer', content: 'no-referrer' },
        { name: 'robots', content: 'noindex' },
    ],
})

const route = useRoute()
const token = typeof route.query.token === 'string' ? route.query.token : ''

const DEFAULT_INVALID = 'Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.'
const state = ref<'checking' | 'form' | 'invalid' | 'done'>('checking')
const invalidMessage = ref(DEFAULT_INVALID)
const doneMessage = ref('')
const isSubmitting = ref(false)
const error = ref('')

const form = useForm({
    validationSchema: toTypedSchema(z.object({
        password: z.string().min(1, 'Sandi baru harus diisi'),
        confirmPassword: z.string().min(1, 'Konfirmasi sandi harus diisi'),
    }).superRefine((data, ctx) => {
        const pwError = validateNewPassword(data.password)
        if (pwError) ctx.addIssue({ code: 'custom', message: pwError, path: ['password'] })
        else if (data.password !== data.confirmPassword) {
            ctx.addIssue({ code: 'custom', message: 'Konfirmasi sandi tidak cocok', path: ['confirmPassword'] })
        }
    })),
})

onMounted(async () => {
    if (!isValidResetTokenFormat(token)) {
        state.value = 'invalid'
        return
    }
    try {
        const res = await $fetch<{ valid: boolean }>('/api/auth/reset-password/check', { method: 'POST', body: { token } })
        state.value = res.valid ? 'form' : 'invalid'
    } catch {
        // Pemeriksaan gagal (mis. jaringan) — tetap tampilkan form; server tetap memvalidasi saat simpan
        state.value = 'form'
    }
})

const onSubmit = form.handleSubmit(async (values) => {
    isSubmitting.value = true
    error.value = ''
    try {
        const res = await $fetch<{ message: string }>('/api/auth/reset-password', {
            method: 'POST',
            body: { token, password: values.password, confirmPassword: values.confirmPassword },
        })
        doneMessage.value = res.message
        state.value = 'done'
        // Server sudah mencabut semua sesi & cookie; samakan state login di sisi klien
        useState('auth.user').value = null
        useCookie('user-session').value = null
    } catch (e: any) {
        const msg = e?.data?.statusMessage || e?.statusMessage
        if (e?.statusCode === 410) {
            invalidMessage.value = msg || DEFAULT_INVALID
            state.value = 'invalid'
        } else if (e?.statusCode === 429) {
            error.value = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.'
        } else {
            error.value = msg || 'Terjadi kesalahan, coba lagi.'
        }
    } finally {
        isSubmitting.value = false
    }
})
</script>
