import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: [
                'resources/css/app.css',
                'resources/js/app.tsx',
                // Entry terpisah untuk PWA petugas posko (offline, tanpa Inertia)
                'resources/js/posko-app/main.tsx',
            ],
            refresh: true,
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                }),
                // Judul & angka besar (tipografi editorial), lisensi SIL OFL
                bunny('Instrument Serif', {
                    weights: [400],
                    styles: ['normal', 'italic'],
                }),
            ],
        }),
        inertia(),
        react({ compiler: true }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
        // Service worker untuk PWA petugas posko (PRD §12.2).
        // Build Laravel ada di public/build, tetapi SW disajikan dari /sw.js
        // (ServiceWorkerController) agar scope-nya "/" dan bisa mengontrol /posko-app.
        VitePWA({
            buildBase: '/build/',
            outDir: 'public/build',
            scope: '/',
            base: '/',
            registerType: 'autoUpdate',
            injectRegister: null, // registrasi manual di posko-app/main.tsx
            filename: 'sw.js',
            manifestFilename: 'manifest.webmanifest',
            manifest: {
                name: 'Rakan Posko — Petugas',
                short_name: 'Rakan Posko',
                description:
                    'Laporan posko pengungsian yang tetap berjalan tanpa sinyal.',
                start_url: '/posko-app',
                scope: '/',
                display: 'standalone',
                background_color: '#ffffff',
                theme_color: '#0f766e',
                lang: 'id',
                icons: [
                    {
                        src: '/pwa/icon-192.png',
                        sizes: '192x192',
                        type: 'image/png',
                    },
                    {
                        src: '/pwa/icon-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                    },
                    {
                        src: '/pwa/maskable-512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,woff2,png,svg}'],
                // sw.js disajikan dari "/", sedangkan aset ada di /build/assets.
                // Tanpa ini URL precache "assets/x.js" akan dicari di /assets/x.js.
                modifyURLPrefix: { '': '/build/' },
                // Runtime Workbox digabung ke sw.js agar tidak ada importScripts
                // relatif yang salah alamat (/workbox-*.js).
                inlineWorkboxRuntime: true,
                // Catatan: plugin otomatis mem-precache "manifest.webmanifest"
                // (relatif ke /sw.js → /manifest.webmanifest). Karena itu manifest
                // juga disajikan dari root oleh ServiceWorkerController::manifest.
                navigateFallback: '/posko-app',
                navigateFallbackAllowlist: [/^\/posko-app/],
                additionalManifestEntries: [
                    {
                        url: '/posko-app',
                        revision:
                            process.env.APP_BUILD_ID ?? Date.now().toString(),
                    },
                    {
                        url: '/pwa/icon-192.png',
                        revision: '1',
                    },
                ],
                runtimeCaching: [
                    {
                        urlPattern: /\/api\/v1\/(bootstrap|ping)/,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'api-ref',
                            networkTimeoutSeconds: 5,
                        },
                    },
                ],
                // JANGAN cache POST /api/v1/sync (method POST tidak di-cache Workbox).
            },
            devOptions: { enabled: false },
        }),
    ]),
    server: {
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
        },
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            // Dokumen proyek (PRD, TASKS, dll.) tidak diformat ulang otomatis
            '**/*.md',
            'composer.json',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
