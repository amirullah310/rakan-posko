# PRD — Rakan Posko

> **Product Requirements Document**
> Versi 1.0 · 2 Desember 2026 · Tim KomitPNL (Politeknik Negeri Lhokseumawe)
> Lomba: IT Competition 2026 HIMATIF Polindra — cabang **Web Development**, subtema **Pelayanan Publik**
> Batas pengumpulan karya: **28 Desember 2026** · Babak final (Zoom): **10 Januari 2027**

Dokumen ini adalah sumber kebenaran tunggal (single source of truth) untuk membangun Rakan Posko. Semua keputusan teknis, scope, dan definisi "selesai" mengacu ke sini. Jika kode dan PRD bertentangan, PRD yang benar sampai PRD diubah secara sadar.

---

## Daftar Isi

1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Masalah & Tujuan](#2-masalah--tujuan)
3. [Pengguna & Peran](#3-pengguna--peran)
4. [Scope](#4-scope)
5. [Kebutuhan Fungsional](#5-kebutuhan-fungsional)
6. [Kebutuhan Non-Fungsional](#6-kebutuhan-non-fungsional)
7. [Tech Stack (detail)](#7-tech-stack-detail)
8. [Arsitektur](#8-arsitektur)
9. [Struktur Proyek](#9-struktur-proyek)
10. [Model Data & Migrasi](#10-model-data--migrasi)
11. [Logika Inti: NeedCalculator](#11-logika-inti-needcalculator)
12. [Offline-First & Protokol Sinkronisasi](#12-offline-first--protokol-sinkronisasi)
13. [Spesifikasi API](#13-spesifikasi-api)
14. [Rute Web & Halaman](#14-rute-web--halaman)
15. [Desain UI](#15-desain-ui)
16. [Seed Data & Akun Demo](#16-seed-data--akun-demo)
17. [Pengujian](#17-pengujian)
18. [Deployment](#18-deployment)
19. [Keamanan & Privasi](#19-keamanan--privasi)
20. [Kriteria Penilaian Lomba → Fitur](#20-kriteria-penilaian-lomba--fitur)
21. [Skenario Demo Final](#21-skenario-demo-final)
22. [Risiko & Mitigasi](#22-risiko--mitigasi)
23. [Pertanyaan Terbuka](#23-pertanyaan-terbuka)

---

## 1. Ringkasan Produk

**Rakan Posko** (bahasa Aceh: "kawan posko") adalah aplikasi web *offline-first* yang mempertemukan kebutuhan posko pengungsian bencana dengan relawan dan donatur.

- Petugas posko melaporkan **komposisi pengungsi per kategori** dan **stok logistik** dari HP — **tetap bisa walau tanpa sinyal**.
- Server menghitung **kekurangan per barang** dan memberi status posko **merah / kuning / hijau**.
- Peta publik menampilkan semua posko dan kebutuhannya.
- Relawan **mengklaim** barang spesifik; status bantuan dilacak sampai **diterima** posko; stok bertambah otomatis.
- Koordinator memantau seluruh wilayah dan posko yang **tidak melapor > 24 jam**.

Tagline: *Offline-first disaster aid coordination*.

## 2. Masalah & Tujuan

### 2.1 Masalah (konteks banjir Aceh, akhir November 2025)

| # | Masalah | Bukti (lihat proposal untuk sitasi lengkap) |
|---|---|---|
| P1 | Bantuan ada tetapi tidak sampai; menumpuk di titik yang mudah dijangkau | Warga Aceh Tamiang kelaparan walau suplai ada di posko induk; warga pedalaman Bener Meriah tak tersentuh |
| P2 | Pendataan hanya per KK, kebutuhan kelompok rentan (bayi, ibu hamil) tidak terhitung | Kebutuhan susu anak, bayi, ibu hamil belum terpenuhi merata |
| P3 | Sistem digital mati saat sinyal mati | Listrik & jaringan putus ±2 pekan; per 5 Des 2025 baru 52,4% BTS Aceh aktif |

### 2.2 Tujuan Produk

| Kode | Tujuan | Menjawab |
|---|---|---|
| G1 | Kebutuhan setiap posko terlihat publik secara terkini | P1 |
| G2 | Kebutuhan dihitung dari komposisi pengungsi per kategori | P2 |
| G3 | Pelaporan posko tetap berjalan tanpa internet | P3 |
| G4 | Bantuan tidak dikirim berlebih ke satu posko (klaim aktif dikurangkan) | P1 |

### 2.3 Tujuan Lomba (yang sama pentingnya)

- Lolos final (penyisihan): Fungsionalitas 30%, Tema & Problem Solving 20%, UI/UX 20%, Kualitas Kode 20%, Kreativitas 10%.
- Menang final: Fungsionalitas 30%, UI/UX 20%, Kualitas Kode 10%, Presentasi & Demo 20%, Tanya Jawab teknis 20%.
- Konsekuensi: **4 fitur inti tanpa error > banyak fitur setengah jadi.** Kode harus bersih dan bisa dijelaskan oleh ketiga anggota tim.

## 3. Pengguna & Peran

| Peran (`UserRole`) | Siapa | Perangkat utama | Kebutuhan |
|---|---|---|---|
| `guest` (tanpa login) | Masyarakat umum | HP/laptop | Lihat peta & kebutuhan agregat |
| `relawan` | Relawan, donatur, komunitas, kampus | HP | Lihat kebutuhan, klaim, update status kirim |
| `petugas` | Pengelola satu posko | **HP Android, sinyal buruk** | Lapor pengungsi & stok offline, konfirmasi bantuan |
| `koordinator` | BPBD / posko induk / koordinator relawan | Laptop | Dashboard wilayah, verifikasi posko |

Aturan peran:
- Satu `petugas` mengelola tepat satu posko (relasi `poskos.petugas_id`). Satu posko boleh punya lebih dari satu petugas di masa depan — **out of scope**; desain DB tetap memakai `petugas_id` tunggal.
- Registrasi publik membuat akun `relawan`. Akun `petugas` dibuat lewat alur "Daftarkan Posko" (posko berstatus belum terverifikasi sampai koordinator memverifikasi). Akun `koordinator` hanya lewat seeder.

## 4. Scope

### 4.1 Fitur Inti (WAJIB, prioritas P0)

| ID | Fitur |
|---|---|
| F1 | Laporan posko offline (PWA) |
| F2 | Mesin hitung kebutuhan (`NeedCalculator`) + status posko |
| F3 | Peta kebutuhan publik (Leaflet) dengan auto-refresh |
| F4 | Klaim & lacak bantuan (relawan → posko) |
| F5 | Dashboard koordinator + verifikasi posko |

### 4.2 Nice-to-have (P1, hanya jika F1–F5 stabil sebelum 21 Des)

- Ekspor rekap CSV/PDF untuk koordinator.
- Tombol "Bagikan ke WhatsApp" (link `https://wa.me/?text=...`) di detail posko.
- Filter peta per kabupaten/kecamatan dan per status.
- Laravel Reverb (WebSocket) menggantikan polling.

### 4.3 Out of Scope (JANGAN dibuat)

- Payment gateway / donasi uang.
- Data pribadi pengungsi (nama, NIK, alamat). Hanya jumlah agregat.
- Aplikasi native Android/iOS.
- Chat antar pengguna.
- Multi-bahasa (UI hanya Bahasa Indonesia).
- Peta offline (tile map tidak di-cache untuk offline; hanya halaman petugas posko yang offline).

## 5. Kebutuhan Fungsional

Format: **User story** → **Kriteria penerimaan (AC)**. Semua AC harus punya test (lihat §17) atau dicek manual di checklist demo.

### F1 — Laporan Posko Offline

**F1.1** Sebagai petugas, saya bisa memasang aplikasi posko ke layar utama HP.
- AC1: `/posko-app` memiliki web app manifest valid (nama, ikon 192 & 512, `display: standalone`, `start_url: /posko-app`).
- AC2: Chrome Android menampilkan prompt install / menu "Install app".

**F1.2** Sebagai petugas, saya bisa login sekali lalu tetap bisa membuka aplikasi tanpa internet.
- AC1: Login di PWA memanggil `POST /api/v1/auth/token` dan menyimpan token + profil + data posko ke IndexedDB.
- AC2: Setelah login sukses dan `bootstrap` selesai, mematikan jaringan lalu me-refresh `/posko-app` tetap menampilkan aplikasi (dari cache service worker).
- AC3: Token berlaku 30 hari. Jika token kedaluwarsa saat online, tampilkan layar login lagi **tanpa menghapus antrean data pending**.

**F1.3** Sebagai petugas, saya bisa membuat laporan komposisi pengungsi.
- AC1: Form berisi 6 kategori eksklusif (`dewasa`, `anak`, `balita`, `bayi`, `ibu_hamil`, `lansia`) + `disabilitas` (overlay, bukan penjumlah) + `catatan` opsional (maks 500 karakter).
- AC2: Validasi: integer ≥ 0, maks 10.000 per kategori; `disabilitas` ≤ total. Validasi dijalankan di klien (offline) DAN di server.
- AC3: Saat disimpan, record mendapat `uuid` (v4, dari `crypto.randomUUID()`), `recorded_at` (ISO 8601 waktu perangkat), status lokal `pending`.
- AC4: Form kosong/terisi ulang dengan nilai laporan terakhir (lokal atau dari server) agar petugas cukup mengubah angka yang berubah.

**F1.4** Sebagai petugas, saya bisa mencatat stok masuk/keluar.
- AC1: Pilih item dari katalog (tersimpan lokal dari `bootstrap`), isi jumlah > 0, pilih tipe `masuk` atau `keluar`, catatan opsional.
- AC2: `keluar` tidak boleh membuat stok lokal negatif (validasi klien terhadap stok lokal saat itu; server tetap menerima tetapi mencatat `stock_negative` di log jika terjadi akibat urutan sinkron).
- AC3: Record mendapat `uuid`, `recorded_at`, status `pending`.

**F1.5** Sebagai petugas, saya tahu status sinkronisasi.
- AC1: Banner status selalu terlihat: `Online` / `Offline` (dari `navigator.onLine` + hasil ping `GET /api/v1/ping`).
- AC2: Badge "N data menunggu sinyal" = jumlah record `pending` di IndexedDB (reaktif via `useLiveQuery`).
- AC3: Saat sinkron berhasil, tampil toast "Semua data terkirim" dan badge menjadi 0.
- AC4: Tombol "Kirim sekarang" memicu sinkron manual.

**F1.6** Sinkronisasi otomatis.
- AC1: Sinkron dipicu oleh: event `online`, interval 30 detik saat ada `pending`, aplikasi dibuka, tombol manual.
- AC2: Hanya satu proses sinkron berjalan pada satu waktu (lock in-memory).
- AC3: Batch maks 100 record per request; sisa dikirim di iterasi berikutnya.
- AC4: Record yang diterima server (`accepted` atau `duplicates`) ditandai `synced`; yang `rejected` ditandai `failed` dengan pesan error dan ditampilkan di daftar "Perlu diperbaiki".
- AC5: Gagal jaringan (timeout 15 detik, error fetch) → record tetap `pending`, retry dengan backoff (30s, 60s, 120s, maks 5 menit).

**F1.7** Konfirmasi penerimaan bantuan (offline-capable).
- AC1: Daftar "Bantuan Masuk" menampilkan klaim berstatus `diklaim`/`dikirim` untuk posko ini (dari cache `bootstrap` terakhir).
- AC2: Tombol "Konfirmasi Diterima" + input jumlah diterima (default = qty klaim, boleh lebih kecil). Menyimpan `pledge_confirmation` dengan `uuid` ke antrean.
- AC3: Saat sinkron, server mengubah pledge → `diterima` dan membuat `stock_movements` tipe `masuk` (lihat §12.5).

### F2 — Mesin Hitung Kebutuhan

**F2.1** Kekurangan per item dihitung otomatis setiap ada perubahan data posko (laporan, stok, klaim).
- AC1: Rumus sesuai §11. Hasil disimpan sebagai cache di `posko_needs` (tabel) dan `poskos.status`, `poskos.status_reason`, `poskos.needs_updated_at`.
- AC2: Dihitung ulang via `RecalculatePoskoNeeds` job (queue `sync` driver `database`; di lokal boleh `sync`). Hitung ulang juga dijadwalkan tiap 15 menit oleh scheduler (untuk aturan "tidak melapor > 24 jam").
- AC3: Unit test mencakup minimal 12 skenario (lihat §17.2).

**F2.2** Status posko.
- AC1: Aturan sesuai §11.4. Urutan prioritas: `belum_terverifikasi` (tidak tampil publik) → `tidak_melapor` → `merah` → `kuning` → `hijau`.
- AC2: `status_reason` berisi kalimat Indonesia singkat, mis. "Air bersih cukup 0,4 hari" atau "Tidak ada laporan sejak 26 jam".

### F3 — Peta Kebutuhan

**F3.1** Sebagai pengunjung, saya melihat semua posko terverifikasi di peta.
- AC1: Halaman `/` menampilkan peta Leaflet (tile OpenStreetMap) berpusat di Lhokseumawe (lat 5.18, lng 97.14, zoom 11) dan auto-fit ke semua marker.
- AC2: Marker berwarna sesuai status (merah/kuning/hijau/abu-abu untuk `tidak_melapor`) + legenda.
- AC3: Panel samping (desktop) / bottom sheet (mobile) berisi daftar posko diurutkan: merah → tidak_melapor → kuning → hijau, lalu `needs_score` menurun.
- AC4: Ringkasan di atas peta: total posko, total pengungsi, jumlah posko merah.

**F3.2** Auto-refresh.
- AC1: Data peta diambil dari `GET /api/v1/map/poskos` setiap **10 detik** (pakai `setInterval` + abort controller; pause saat tab tidak terlihat via `document.visibilityState`).
- AC2: Perubahan warna marker terjadi tanpa reload halaman dan tanpa peta "melompat" (jangan re-fit bounds setelah load pertama).

**F3.3** Detail posko.
- AC1: Klik marker/daftar → `/poskos/{id}` (Inertia page) atau drawer, menampilkan: nama, gampong/kecamatan/kabupaten, waktu laporan terakhir ("12 menit lalu"), komposisi pengungsi, tabel kebutuhan (item, butuh 3 hari, tersedia, sedang dikirim, **kurang**), tombol "Bantu Penuhi" (ke form klaim; jika belum login → login).

### F4 — Klaim & Lacak Bantuan

**F4.1** Sebagai relawan, saya melihat daftar kebutuhan lintas posko.
- AC1: `/kebutuhan` menampilkan baris (posko × item) dengan `kurang > 0`, diurutkan: status posko (merah dulu), lalu prioritas item (`tinggi` dulu), lalu `kurang` terbesar.
- AC2: Filter: kabupaten, item.

**F4.2** Sebagai relawan, saya mengklaim kebutuhan.
- AC1: Form: qty (1 ≤ qty ≤ `kurang` saat ini), perkiraan tiba (`eta`, opsional, ≥ sekarang), catatan.
- AC2: Server memvalidasi ulang `qty ≤ kurang` di dalam transaksi DB dengan `lockForUpdate` pada baris `posko_needs` terkait — mencegah dua relawan mengklaim melebihi kebutuhan.
- AC3: Setelah klaim, `posko_needs` dihitung ulang sehingga `kurang` berkurang segera.

**F4.3** Alur status klaim (state machine, enum `PledgeStatus`):

```
diklaim ──(relawan: tandai dikirim)──▶ dikirim ──(petugas: konfirmasi)──▶ diterima
   │                                     │
   └──(relawan/koordinator: batal)──▶ batal ◀──(relawan/koordinator: batal)
```

- AC1: Transisi lain ditolak (HTTP 422, pesan "Perubahan status tidak valid").
- AC2: Setiap transisi dicatat di `pledge_events`.
- AC3: Klaim `diklaim` tanpa update > 48 jam otomatis `batal` oleh scheduler (`reason: kedaluwarsa`), agar kebutuhan tidak "tertahan".
- AC4: `/relawan/klaim` menampilkan klaim milik relawan beserta status dan tombol aksi yang valid saja.

**F4.4** Konfirmasi penerimaan (lihat F1.7) juga tersedia di web untuk petugas yang sedang online.

### F5 — Dashboard Koordinator

**F5.1** Ringkasan wilayah.
- AC1: Kartu: jumlah posko terverifikasi, total pengungsi (per kategori), posko merah, posko tidak melapor, klaim aktif, bantuan diterima 24 jam terakhir.
- AC2: Tabel posko kritis (merah + tidak_melapor) dengan kolom: posko, kecamatan, alasan status, laporan terakhir, petugas (nama + no. HP, tombol `tel:`).

**F5.2** Verifikasi posko.
- AC1: Daftar posko `verified_at IS NULL`. Tombol "Verifikasi" dan "Tolak" (hapus lunak, `rejected_at`).
- AC2: Posko belum terverifikasi tidak muncul di peta publik maupun `/kebutuhan`.

**F5.3** Koordinator dapat membuka halaman detail posko mana pun dan melihat riwayat laporan (10 terakhir) serta pergerakan stok (20 terakhir).

### F0 — Fitur Pendukung

- **Registrasi relawan** (starter kit Fortify) + field `phone`.
- **Daftarkan Posko**: form publik (login wajib) → nama posko, kabupaten, kecamatan, gampong, titik koordinat (klik di peta mini atau tombol "Gunakan lokasi saya"), jumlah awal pengungsi. Akun pengaju berubah role menjadi `petugas`.
- **Halaman Tentang**: penjelasan singkat aplikasi + arti nama "Rakan Posko" (bahan presentasi).

## 6. Kebutuhan Non-Fungsional

| Kode | Kebutuhan | Target terukur |
|---|---|---|
| NF1 | Performa peta | `GET /api/v1/map/poskos` < 300 ms untuk 200 posko (pakai cache `posko_needs`, tanpa hitung on-the-fly) |
| NF2 | Ukuran bundle PWA petugas | JS awal ≤ 250 KB gzip (pisahkan entry dari halaman Inertia; jangan impor Leaflet di PWA) |
| NF3 | Offline | Seluruh alur F1.3, F1.4, F1.7 bisa dilakukan dengan DevTools "Offline" setelah login |
| NF4 | Responsif | Semua halaman usable di lebar 360 px; target sentuh ≥ 44×44 px (PWA petugas: ≥ 48 px) |
| NF5 | Aksesibilitas | Kontras teks ≥ 4.5:1; status tidak hanya dibedakan warna (pakai label teks + ikon) |
| NF6 | Keandalan sinkron | Mengirim batch yang sama 2× tidak menambah baris DB (test wajib) |
| NF7 | Kualitas kode | PHPStan/Larastan level 6 tanpa error (jika ditambahkan), Pint bersih, ESLint + `tsc --noEmit` bersih, semua test hijau |
| NF8 | Waktu | Semua waktu disimpan UTC di DB, ditampilkan `Asia/Jakarta` (WIB) |
| NF9 | Bahasa | UI Bahasa Indonesia; identifier kode, nama tabel/kolom Bahasa Inggris kecuali nama kategori domain (`dewasa`, `balita`, dll.) |

## 7. Tech Stack (detail)

> Prinsip: **pakai yang sudah dikuasai tim, minim dependensi, satu repo, satu deploy.** Jangan menambah paket di luar daftar ini tanpa mencatatnya di bagian "Keputusan" di `docs/DECISIONS.md` beserta alasannya.

### 7.1 Ringkasan

| Lapisan | Teknologi | Versi target | Catatan |
|---|---|---|---|
| Runtime | PHP | **8.4** (min 8.3) | Wajib untuk Laravel 13 |
| Framework | Laravel | **13.x** | Dibuat dari starter kit React resmi |
| Auth web | Laravel Fortify | bawaan starter kit | Login, register, reset password |
| Auth API (PWA) | Laravel Sanctum | `php artisan install:api` | Personal access token untuk PWA |
| Bridge SPA | Inertia.js (laravel + react adapter) | versi bawaan starter kit | **Ikuti versi di `composer.json`/`package.json` hasil scaffold; jangan upgrade/downgrade manual** |
| UI | React | 19 | Bawaan starter kit |
| Bahasa FE | TypeScript | bawaan starter kit, `strict: true` | Tidak ada `any` tanpa komentar alasan |
| CSS | Tailwind CSS | 4 | Bawaan starter kit |
| Komponen | shadcn/ui | bawaan starter kit | Tambah komponen via CLI `npx shadcn@latest add <name>` |
| Ikon | lucide-react | bawaan starter kit | |
| Route helper | Laravel Wayfinder | jika bawaan starter kit | Pakai untuk URL bertipe di FE; jika tidak ada, pakai `route()` Ziggy/helper bawaan |
| Peta | `leaflet` 1.9.x + `react-leaflet` (versi yang kompatibel React 19) | | Tile: OpenStreetMap standar, atribusi wajib tampil |
| Offline storage | `dexie` 4.x + `dexie-react-hooks` | | IndexedDB wrapper + `useLiveQuery` |
| Service worker | `vite-plugin-pwa` 1.x (Workbox 7) | | Strategi `generateSW`; konfigurasi khusus Laravel §12.2 |
| Tanggal | `date-fns` + locale `id` | | Format "12 menit lalu" |
| Validasi FE (PWA) | `zod` | | Validasi form offline; skema dicerminkan dari Form Request |
| Database | MySQL 8.0+ (produksi) / SQLite (lokal & test) | | Migrasi harus kompatibel keduanya |
| Queue | driver `database` | | Job `RecalculatePoskoNeeds`. Lokal/test: `sync` |
| Scheduler | Laravel Scheduler | | `schedule:run` via cron tiap menit di server |
| Test | Pest (+ plugin Laravel) | bawaan scaffold `--pest` | Unit + Feature |
| Lint PHP | Laravel Pint | bawaan | `vendor/bin/pint` |
| Lint FE | ESLint + Prettier | bawaan starter kit | |
| Build | Vite | bawaan starter kit | |
| Node | Node.js 22 LTS | | |
| Real-time (opsional P1) | Laravel Reverb | | Hanya jika hosting mendukung proses long-running |

### 7.2 Alasan Pemilihan

- **Laravel + Inertia + React (monolit)**: tim sudah menguasai; satu repo memudahkan juri menilai struktur; tidak perlu memelihara API terpisah untuk halaman web.
- **PWA terpisah dari Inertia untuk petugas posko**: halaman Inertia membutuhkan respons server untuk setiap navigasi, sehingga tidak bisa offline. Karena itu aplikasi petugas adalah **React SPA mandiri** (entry Vite sendiri) yang berbicara ke API JSON, di-cache oleh service worker.
- **Dexie**: API IndexedDB mentah bertele-tele dan rawan bug; Dexie memberi query reaktif (`useLiveQuery`) sehingga badge "N data menunggu" otomatis ter-update.
- **Polling 10 detik, bukan WebSocket**: lebih sedikit komponen yang bisa gagal saat live demo, tidak butuh proses long-running di hosting. Reverb hanya P1.
- **Leaflet + OSM**: gratis, tanpa API key, ringan.
- **Append-only untuk laporan & stok**: menghilangkan konflik sinkronisasi (dijelaskan §12.4) — ini poin kuat untuk tanya jawab juri.

### 7.3 Perintah Scaffold

```bash
# Laravel installer terbaru
composer global require laravel/installer

laravel new rakan-posko
# Pilih: Starter kit = React, Authentication = Laravel built-in, Testing = Pest, Database = SQLite (lokal), npm install = Yes

cd rakan-posko
php artisan install:api            # Sanctum + routes/api.php
npm install leaflet react-leaflet dexie dexie-react-hooks date-fns zod
npm install -D vite-plugin-pwa @types/leaflet
```

Setelah scaffold, **catat versi aktual** (Laravel, Inertia, React, Tailwind, vite-plugin-pwa, react-leaflet) ke `docs/DECISIONS.md`.

## 8. Arsitektur

```
┌───────────────────────────┐        sync (JSON, Bearer token)        ┌──────────────────────────────────────┐
│ HP Petugas Posko (PWA)    │ ──────────────────────────────────────▶ │ Laravel 13                           │
│ React SPA (entry: posko)  │                                         │  ├─ Api\V1\SyncController            │
│ Service Worker (Workbox)  │ ◀────────────── bootstrap ───────────── │  ├─ Api\V1\BootstrapController       │
│ Dexie (IndexedDB) outbox  │                                         │  ├─ Services\SyncService             │
└───────────────────────────┘                                         │  ├─ Services\NeedCalculator ◀─ Job   │
                                                                      │  ├─ Web controllers (Inertia)        │
┌───────────────────────────┐        Inertia (HTML/JSON)              │  └─ Scheduler (15 mnt, 48 jam)       │
│ Browser Relawan/Koord/Umum│ ◀─────────────────────────────────────▶ │                                      │
│ Inertia + React + Leaflet │  polling GET /api/v1/map/poskos (10 s)  │  MySQL 8                              │
└───────────────────────────┘                                         └──────────────────────────────────────┘
```

Aturan arsitektur:
1. **Controller tipis.** Logika bisnis di `app/Services` atau `app/Actions`. Controller hanya: authorize → validate (Form Request) → panggil service → return response/Resource.
2. **Satu-satunya tempat menghitung kebutuhan adalah `NeedCalculator`.** Tidak ada perhitungan kebutuhan di frontend (frontend hanya menampilkan `posko_needs`). Pengecualian: PWA boleh menampilkan stok lokal (jumlah movements lokal) untuk validasi `keluar`.
3. **Semua penulisan dari PWA lewat `SyncService`** dalam transaksi DB.
4. **Enum PHP** untuk semua nilai tetap (`UserRole`, `PoskoStatus`, `PledgeStatus`, `StockMovementType`, `ItemBasis`, `ItemConsumption`, `ItemPriority`, `RefugeeCategory`), di-cast di model.
5. **Policies** untuk otorisasi (`PoskoPolicy`, `PledgePolicy`). Jangan cek role inline di controller.
6. **API Resources** untuk semua respons JSON API.

## 9. Struktur Proyek

Hanya file/folder yang ditambahkan/diubah dari starter kit:

```
app/
  Enums/
    UserRole.php              # guest tidak disimpan; relawan|petugas|koordinator
    PoskoStatus.php           # belum_terverifikasi|tidak_melapor|merah|kuning|hijau
    PledgeStatus.php          # diklaim|dikirim|diterima|batal  (+ method canTransitionTo())
    StockMovementType.php     # masuk|keluar|koreksi
    RefugeeCategory.php       # dewasa|anak|balita|bayi|ibu_hamil|lansia
    ItemBasis.php             # semua|non_bayi|balita|bayi_balita|ibu_hamil|lansia
    ItemConsumption.php       # harian|sekali
    ItemPriority.php          # tinggi|sedang|rendah
  Models/
    User.php  Posko.php  Item.php  PoskoReport.php  StockMovement.php
    Pledge.php  PledgeEvent.php  PoskoNeed.php  SyncBatch.php
  Services/
    NeedCalculator.php        # murni: input data → output kebutuhan & status (tanpa query DB)
    PoskoNeedsRepository.php  # ambil data dari DB → panggil NeedCalculator → simpan posko_needs & status
    SyncService.php           # proses payload sync secara idempoten
    PledgeService.php         # klaim (dengan lock), transisi status, konfirmasi
  Jobs/
    RecalculatePoskoNeeds.php
  Console/ (atau routes/console.php untuk schedule)
    # schedule: recalc semua posko /15 mnt; expire pledges /jam
  Http/
    Controllers/
      Api/V1/AuthTokenController.php
      Api/V1/BootstrapController.php
      Api/V1/SyncController.php
      Api/V1/MapController.php
      Api/V1/PingController.php
      MapPageController.php          # "/"
      PoskoController.php            # show, create/store (daftarkan posko)
      NeedController.php             # "/kebutuhan"
      PledgeController.php           # store, updateStatus, index (milik saya)
      Coordinator/DashboardController.php
      Coordinator/PoskoVerificationController.php
      PoskoAppController.php         # "/posko-app" (Blade shell PWA)
      ServiceWorkerController.php    # "/sw.js" dengan header Service-Worker-Allowed
    Requests/
      SyncRequest.php  StorePledgeRequest.php  UpdatePledgeStatusRequest.php  StorePoskoRequest.php
    Resources/
      MapPoskoResource.php  PoskoDetailResource.php  PoskoNeedResource.php  PledgeResource.php  ItemResource.php
  Policies/
    PoskoPolicy.php  PledgePolicy.php
database/
  migrations/  (lihat §10)
  seeders/
    ItemSeeder.php  DemoUserSeeder.php  DemoPoskoSeeder.php  DatabaseSeeder.php
  factories/
    PoskoFactory.php  PoskoReportFactory.php  StockMovementFactory.php  PledgeFactory.php
resources/
  views/
    posko-app.blade.php       # shell HTML PWA, @vite('resources/js/posko-app/main.tsx')
  js/
    pages/                    # Inertia pages (konvensi starter kit; cek huruf kecil/besar folder)
      map/index.tsx
      poskos/show.tsx  poskos/create.tsx
      needs/index.tsx
      pledges/index.tsx
      coordinator/dashboard.tsx  coordinator/verification.tsx
      about.tsx
    components/
      map/posko-map.tsx  map/status-legend.tsx  map/posko-marker.tsx
      posko/status-badge.tsx  posko/needs-table.tsx  posko/refugee-summary.tsx
      pledge/pledge-form.tsx  pledge/pledge-status-badge.tsx
    hooks/
      use-polling.ts
    lib/
      status.ts               # warna, label, ikon per status (sumber tunggal FE)
      format.ts               # angka (id-ID), waktu relatif
    types/
      domain.ts               # tipe TS untuk Posko, Item, Need, Pledge (cermin Resources)
    posko-app/                # PWA petugas — TIDAK memakai Inertia
      main.tsx
      app.tsx                 # router sederhana (state-based / hash), tanpa react-router jika bisa
      db.ts                   # skema Dexie
      api.ts                  # fetch wrapper (timeout, bearer token)
      sync.ts                 # outbox processor + backoff + lock
      schemas.ts              # zod
      screens/
        login.tsx  home.tsx  report-form.tsx  stock-form.tsx  incoming-aid.tsx  failed-items.tsx
      components/
        connection-banner.tsx  pending-badge.tsx  big-number-input.tsx
public/
  pwa/icon-192.png  pwa/icon-512.png  pwa/maskable-512.png
tests/
  Unit/NeedCalculatorTest.php
  Feature/SyncTest.php  PledgeFlowTest.php  MapApiTest.php  CoordinatorTest.php  PoskoRegistrationTest.php  AuthTokenTest.php
docs/
  PRD.md  TASKS.md  DECISIONS.md  LEARNING.md
```

## 10. Model Data & Migrasi

Konvensi: `id` bigint auto-increment; `timestamps()` di semua tabel kecuali disebut; foreign key `constrained()->cascadeOnDelete()` kecuali disebut; semua `*_at` domain disimpan UTC.

### 10.1 `users` (ubah migrasi starter kit)

| Kolom | Tipe | Catatan |
|---|---|---|
| name, email, password, ... | bawaan | |
| `phone` | string(20) nullable | untuk tombol `tel:` |
| `role` | string(20) default `relawan` | cast `UserRole` |

### 10.2 `poskos`

| Kolom | Tipe | Catatan |
|---|---|---|
| `name` | string(120) | "Posko Meunasah Blang Pulo" |
| `kabupaten` | string(60) | "Kota Lhokseumawe" |
| `kecamatan` | string(60) | |
| `gampong` | string(80) | |
| `address_note` | string(255) nullable | patokan lokasi |
| `lat` | decimal(10,7) | |
| `lng` | decimal(10,7) | |
| `petugas_id` | foreignId → users, nullable, `nullOnDelete` | |
| `verified_at` | timestamp nullable | |
| `rejected_at` | timestamp nullable | |
| `last_report_at` | timestamp nullable | = max `posko_reports.recorded_at` |
| `status` | string(30) default `belum_terverifikasi` | cast `PoskoStatus`; cache |
| `status_reason` | string(255) nullable | cache |
| `needs_score` | unsignedInteger default 0 | cache, untuk urutan daftar (§11.5) |
| `total_refugees` | unsignedInteger default 0 | cache dari laporan terbaru |
| `needs_updated_at` | timestamp nullable | |

Index: `status`, `verified_at`, (`kabupaten`, `kecamatan`).

### 10.3 `items` (katalog, diisi seeder)

| Kolom | Tipe | Catatan |
|---|---|---|
| `code` | string(40) unique | `AIR_BERSIH` |
| `name` | string(80) | "Air bersih" |
| `unit` | string(20) | "liter" |
| `basis` | string(20) | cast `ItemBasis` |
| `consumption` | string(10) | cast `ItemConsumption`: `harian` / `sekali` |
| `rate` | decimal(10,3) | per orang per hari (`harian`) atau per orang total (`sekali`) |
| `priority` | string(10) | cast `ItemPriority` |
| `source_note` | string(255) nullable | rujukan angka `rate` (WAJIB diisi; "ASUMSI — perlu validasi" jika belum ada) |
| `sort_order` | unsignedSmallInteger | |

### 10.4 `posko_reports` (append-only)

| Kolom | Tipe | Catatan |
|---|---|---|
| `uuid` | uuid **unique** | dibuat klien |
| `posko_id` | foreignId | |
| `reported_by` | foreignId → users | |
| `dewasa`, `anak`, `balita`, `bayi`, `ibu_hamil`, `lansia` | unsignedInteger | kategori eksklusif |
| `disabilitas` | unsignedInteger | overlay, ≤ total |
| `note` | string(500) nullable | |
| `recorded_at` | timestamp | waktu perangkat |
| `synced_at` | timestamp | waktu server menerima |
| `sync_batch_id` | foreignId nullable → sync_batches | |
| `created_at` saja | | tidak ada `updated_at` (append-only) |

Index: (`posko_id`, `recorded_at`).
**Tidak ada endpoint update/delete.** Koreksi = buat laporan baru.

### 10.5 `stock_movements` (append-only)

| Kolom | Tipe | Catatan |
|---|---|---|
| `uuid` | uuid unique | klien atau server (untuk movement dari konfirmasi pledge: uuid = uuid konfirmasi) |
| `posko_id` | foreignId | |
| `item_id` | foreignId | |
| `type` | string(10) | `StockMovementType` |
| `qty` | decimal(12,3) | selalu positif; tanda ditentukan `type` (`keluar` = mengurangi; `koreksi` boleh negatif → simpan `qty` bertanda khusus untuk koreksi) |
| `pledge_id` | foreignId nullable | |
| `recorded_by` | foreignId → users | |
| `note` | string(255) nullable | |
| `recorded_at`, `synced_at` | timestamp | |
| `sync_batch_id` | foreignId nullable | |
| `created_at` saja | | |

Stok tersedia per item = Σ(`masuk`.qty) − Σ(`keluar`.qty) + Σ(`koreksi`.qty), minimum 0 untuk perhitungan.

### 10.6 `pledges`

| Kolom | Tipe | Catatan |
|---|---|---|
| `uuid` | uuid unique | dibuat server |
| `posko_id`, `item_id` | foreignId | |
| `volunteer_id` | foreignId → users | |
| `qty` | decimal(12,3) | jumlah diklaim |
| `received_qty` | decimal(12,3) nullable | diisi saat `diterima` |
| `status` | string(10) default `diklaim` | `PledgeStatus` |
| `eta` | timestamp nullable | |
| `note` | string(255) nullable | |
| `shipped_at`, `received_at`, `cancelled_at` | timestamp nullable | |
| `cancel_reason` | string(50) nullable | `relawan`, `koordinator`, `kedaluwarsa` |

Index: (`posko_id`, `item_id`, `status`), (`volunteer_id`, `status`).

### 10.7 `pledge_events`

`pledge_id`, `from_status` nullable, `to_status`, `user_id` nullable (null = sistem), `created_at`.

### 10.8 `posko_needs` (cache hasil NeedCalculator)

| Kolom | Tipe |
|---|---|
| `posko_id`, `item_id` | foreignId, unique bersama |
| `required_qty` | decimal(12,3) |
| `available_qty` | decimal(12,3) |
| `in_transit_qty` | decimal(12,3) |
| `shortage_qty` | decimal(12,3) |
| `coverage_days` | decimal(8,2) nullable (null untuk item `sekali`) |
| `updated_at` | timestamp |

### 10.9 `sync_batches`

`device_id` string(64), `user_id`, `posko_id`, `received`, `accepted`, `duplicates`, `rejected` (unsignedSmallInteger), `client_sent_at` timestamp nullable, `created_at`.

## 11. Logika Inti: NeedCalculator

`App\Services\NeedCalculator` adalah kelas **murni** (tidak menyentuh DB, tidak memanggil `now()` secara langsung — waktu dikirim sebagai parameter) agar mudah di-unit-test.

### 11.1 Input / Output

```php
final class NeedCalculator
{
    public const HORIZON_DAYS = 3;
    public const RED_DAYS = 1.0;
    public const YELLOW_DAYS = 3.0;
    public const STALE_HOURS = 24;

    /**
     * @param RefugeeCounts|null $counts   laporan terbaru (null jika belum pernah lapor)
     * @param array<int, ItemData> $items  katalog
     * @param array<int, float> $available item_id => stok tersedia
     * @param array<int, float> $inTransit item_id => qty pledge status diklaim|dikirim
     */
    public function calculate(
        ?RefugeeCounts $counts,
        array $items,
        array $available,
        array $inTransit,
        ?CarbonImmutable $lastReportAt,
        CarbonImmutable $now,
        bool $verified,
    ): PoskoNeedsResult; // berisi list ItemNeed + PoskoStatus + reason + score
}
```

`RefugeeCounts`, `ItemData`, `ItemNeed`, `PoskoNeedsResult` = readonly DTO di `app/Services/Needs/`.

### 11.2 Populasi per basis

```
total        = dewasa + anak + balita + bayi + ibu_hamil + lansia
semua        = total
non_bayi     = total − bayi
balita       = balita
bayi_balita  = bayi + balita
ibu_hamil    = ibu_hamil
lansia       = lansia
```

### 11.3 Kebutuhan per item

```
N = populasi sesuai item.basis
Jika consumption = harian:
    required   = N × rate × HORIZON_DAYS
    daily      = N × rate
Jika consumption = sekali:
    required   = N × rate
    daily      = null

shortage      = max(0, required − available − inTransit)
coverage_days = daily > 0 ? (available + inTransit) / daily : null
```

Pembulatan: hasil `required` dan `shortage` dibulatkan **ke atas** ke bilangan bulat untuk unit yang tidak bisa dipecah (`pcs`, `bungkus`, `lembar`, `batang`, `kaleng`, `paket`); untuk `liter`/`kg`/`gram` dibulatkan ke 1 desimal. Simpan daftar unit bulat sebagai konstanta.

### 11.4 Status posko (urutan evaluasi)

1. `verified = false` → `belum_terverifikasi`.
2. `lastReportAt = null` atau `now − lastReportAt > 24 jam` → `tidak_melapor`, reason "Tidak ada laporan sejak X jam" / "Belum pernah melapor".
3. `total = 0` → `hijau`, reason "Tidak ada pengungsi".
4. Ada item `priority = tinggi` & `consumption = harian` dengan `coverage_days < 1` → `merah`, reason = item dengan coverage terendah: "{nama} cukup {x} hari".
5. Ada item `priority = tinggi` dengan (`harian` & `coverage_days < 3`) atau (`sekali` & `shortage > 0`) → `kuning`.
6. Selain itu → `hijau`, reason "Kebutuhan utama tercukupi 3 hari".

> Catatan: `coverage_days` memakai `available + inTransit` agar posko yang bantuannya sedang dalam perjalanan tidak terus dianggap merah — ini sengaja; jelaskan di tanya jawab ("status mencerminkan kondisi setelah bantuan yang sudah dijanjikan tiba"). Untuk transparansi, detail posko tetap menampilkan `available` dan `in_transit` terpisah.

### 11.5 Skor urutan (`needs_score`)

```
needs_score = Σ untuk item priority tinggi: min(100, round(shortage/required × 100)) × 3
            + Σ untuk item priority sedang:  min(100, round(shortage/required × 100)) × 2
            + Σ untuk item priority rendah:  min(100, round(shortage/required × 100)) × 1
```
(abaikan item dengan `required = 0`)

### 11.6 Katalog Item Awal (seeder)

> ⚠️ Angka `rate` selain yang bersumber Sphere adalah **ASUMSI** dan WAJIB divalidasi tim (wawancara relawan/BPBD atau rujukan resmi) sebelum proposal final. Setiap item menyimpan `source_note`.

| code | name | unit | basis | consumption | rate | priority | source_note |
|---|---|---|---|---|---|---|---|
| `AIR_BERSIH` | Air bersih | liter | semua | harian | 15 | tinggi | Standar minimum Sphere: 15 L/orang/hari (minum, masak, kebersihan) |
| `BERAS` | Beras | kg | non_bayi | harian | 0.4 | tinggi | Permensos No. 22 Tahun 2019 Pasal 11: indeks bantuan beras 400 g/orang/hari |
| `LAUK_SIAP_SAJI` | Lauk siap saji | bungkus | non_bayi | harian | 2 | sedang | ASUMSI |
| `MPASI` | Makanan pendamping ASI | bungkus | balita | harian | 3 | tinggi | ASUMSI |
| `POPOK` | Popok sekali pakai | pcs | bayi_balita | harian | 5 | tinggi | ASUMSI |
| `SUSU_IBU_HAMIL` | Susu ibu hamil | gram | ibu_hamil | harian | 50 | sedang | ASUMSI |
| `SABUN_MANDI` | Sabun mandi | batang | semua | sekali | 1 | sedang | ASUMSI (Sphere: ±250 g sabun mandi/orang/bulan) |
| `SELIMUT` | Selimut | lembar | semua | sekali | 1 | sedang | ASUMSI |
| `TIKAR` | Tikar/alas tidur | lembar | semua | sekali | 0.2 | sedang | ASUMSI (1 tikar per 5 orang) |
| `PEMBALUT` | Pembalut | pack | non_bayi | sekali | 0.2 | rendah | ASUMSI (kasar; tidak ada data jenis kelamin) |
| `OBAT_DASAR` | Paket obat dasar | paket | semua | sekali | 0.02 | sedang | ASUMSI (1 paket per 50 orang) |
| `TERPAL` | Terpal | lembar | semua | sekali | 0.1 | rendah | ASUMSI |

> **Catatan etis susu formula:** pedoman kemanusiaan tentang pemberian makan bayi dalam situasi darurat menganjurkan perlindungan ASI dan tidak membagikan susu formula secara umum tanpa penilaian tenaga kesehatan. Karena itu katalog **tidak** memuat susu formula; kebutuhan bayi diwakili popok dan MPASI (untuk usia 6–59 bulan dalam kategori balita). Ini bisa menjadi poin bagus saat tanya jawab — tim perlu membaca rujukannya.

## 12. Offline-First & Protokol Sinkronisasi

### 12.1 Komponen

| Komponen | Lokasi | Tugas |
|---|---|---|
| Shell HTML | `resources/views/posko-app.blade.php` via route `GET /posko-app` | Memuat entry Vite PWA |
| Service worker | dibangkitkan vite-plugin-pwa, disajikan di `/sw.js` | Precache aset build + shell `/posko-app` |
| IndexedDB | `resources/js/posko-app/db.ts` | Outbox + cache referensi |
| Outbox processor | `resources/js/posko-app/sync.ts` | Kirim antrean ke `/api/v1/sync` |

### 12.2 Konfigurasi vite-plugin-pwa untuk Laravel

Masalah khas Laravel: hasil build berada di `public/build`, sehingga service worker default ber-scope `/build/` dan HTML shell tidak dihasilkan oleh Vite. Solusi:

```ts
// vite.config.ts (tambahan; pertahankan plugin bawaan starter kit)
import { VitePWA } from 'vite-plugin-pwa';

laravel({
  input: ['resources/css/app.css', 'resources/js/app.tsx', 'resources/js/posko-app/main.tsx'],
  refresh: true,
}),
VitePWA({
  buildBase: '/build/',
  outDir: 'public/build',
  scope: '/',
  base: '/',
  registerType: 'autoUpdate',
  injectRegister: null,            // registrasi manual di posko-app/main.tsx
  filename: 'sw.js',
  manifestFilename: 'manifest.webmanifest',
  manifest: {
    name: 'Rakan Posko — Petugas',
    short_name: 'Rakan Posko',
    start_url: '/posko-app',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0f766e',
    lang: 'id',
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/pwa/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,woff2,png,svg}'],
    navigateFallback: '/posko-app',
    navigateFallbackAllowlist: [/^\/posko-app/],
    additionalManifestEntries: [{ url: '/posko-app', revision: process.env.APP_BUILD_ID ?? Date.now().toString() }],
    runtimeCaching: [
      { urlPattern: /\/api\/v1\/(bootstrap|ping)/, handler: 'NetworkFirst', options: { cacheName: 'api-ref', networkTimeoutSeconds: 5 } },
    ],
    // JANGAN cache POST /api/v1/sync
  },
  devOptions: { enabled: false },
}),
```

Route khusus agar SW ber-scope root:

```php
// routes/web.php
Route::get('/sw.js', ServiceWorkerController::class);   // baca public/build/sw.js
// ServiceWorkerController: response file dengan header
//   Content-Type: application/javascript
//   Service-Worker-Allowed: /
//   Cache-Control: no-cache
```

Registrasi di `posko-app/main.tsx`:
```ts
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js', { scope: '/' });
}
```

Manifest: tautkan di `posko-app.blade.php` → `<link rel="manifest" href="/build/manifest.webmanifest">`.

> Jika konfigurasi ini bermasalah (mis. versi plugin berbeda), alternatif yang diizinkan: tulis service worker manual dengan `workbox-precaching` + strategi `injectManifest`. **Catat keputusannya di `docs/DECISIONS.md`.** Uji SW hanya di build produksi (`npm run build` + `php artisan serve`), bukan `npm run dev`.

HTTPS wajib untuk service worker di produksi (localhost dikecualikan).

### 12.3 Skema Dexie

```ts
// resources/js/posko-app/db.ts
export type SyncState = 'pending' | 'synced' | 'failed';

export interface OutboxReport { uuid: string; posko_id: number; dewasa: number; anak: number; balita: number; bayi: number; ibu_hamil: number; lansia: number; disabilitas: number; note?: string; recorded_at: string; state: SyncState; error?: string; attempts: number; }
export interface OutboxStockMovement { uuid: string; posko_id: number; item_id: number; type: 'masuk' | 'keluar' | 'koreksi'; qty: number; note?: string; recorded_at: string; state: SyncState; error?: string; attempts: number; }
export interface OutboxPledgeConfirmation { uuid: string; pledge_uuid: string; received_qty: number; recorded_at: string; state: SyncState; error?: string; attempts: number; }

db.version(1).stores({
  reports: 'uuid, state, recorded_at',
  stockMovements: 'uuid, state, item_id, recorded_at',
  pledgeConfirmations: 'uuid, state, pledge_uuid',
  meta: 'key',                 // token, user, posko, device_id, last_bootstrap_at
  items: 'id, code',
  serverStock: 'item_id',      // stok server per item saat bootstrap terakhir
  incomingPledges: 'uuid, status',
});
```

`device_id` = UUID dibuat sekali, disimpan di `meta`.
Stok lokal yang ditampilkan = `serverStock` + movements lokal berstatus `pending` (masuk +, keluar −).

### 12.4 Kenapa Bebas Konflik (bahan tanya jawab)

- Laporan dan stok **tidak pernah di-update**, hanya ditambah. Dua HP offline yang sama-sama menambah data tidak saling menimpa.
- "Kondisi pengungsi sekarang" = laporan dengan `recorded_at` terbesar (waktu kejadian, bukan waktu tiba di server). Laporan lama yang baru tersinkron tidak menimpa laporan yang lebih baru.
- Stok = jumlah semua pergerakan, sehingga urutan kedatangan tidak berpengaruh pada hasil akhir.
- Idempoten: `uuid` unique; payload yang sama dikirim ulang → dihitung `duplicates`, tidak ada baris baru.
- Risiko yang diterima: jam HP salah. Mitigasi: server menolak `recorded_at` > `now + 10 menit` (rejected `clock_skew`) dan mencatat `client_sent_at` vs `server_time` di `sync_batches`.

### 12.5 Pemrosesan di Server (`SyncService::process`)

Dalam **satu transaksi DB** per request:
1. Buat `sync_batches`.
2. Untuk setiap `reports[]`: validasi; jika `uuid` sudah ada → `duplicates`; jika `posko_id` bukan posko milik user (kecuali koordinator) → `rejected (forbidden)`; selain itu insert → `accepted`.
3. Sama untuk `stock_movements[]`.
4. Untuk setiap `pledge_confirmations[]`: cari pledge by `pledge_uuid` (posko harus milik user). Jika sudah `diterima` dan `stock_movements.uuid = confirmation.uuid` sudah ada → `duplicates`. Jika status `diklaim`/`dikirim` → set `diterima`, `received_qty`, `received_at`, buat `pledge_events`, buat `stock_movements` (type `masuk`, `uuid = confirmation.uuid`, `pledge_id`). Jika status lain → `rejected (invalid_transition)`.
5. Update `poskos.last_report_at` jika ada laporan baru yang lebih baru.
6. Setelah commit: dispatch `RecalculatePoskoNeeds` untuk posko terdampak.
7. Response §13.4.

## 13. Spesifikasi API

Prefix `/api/v1`. JSON. Auth `Authorization: Bearer <token>` (Sanctum) kecuali disebut publik. Error format Laravel standar (`message`, `errors`). Rate limit: `sync` 60/menit per user; publik `map` 120/menit per IP.

### 13.1 `POST /auth/token` (publik)
Request: `{ "email": "...", "password": "...", "device_name": "Android Chrome" }`
Response 200: `{ "token": "1|abc...", "expires_at": "2027-01-01T00:00:00Z", "user": { "id", "name", "role" }, "posko": { "id", "name", ... } | null }`
422 jika kredensial salah. 403 jika role bukan `petugas`/`koordinator`. Token ability: `['posko-app']`, expiry 30 hari.

### 13.2 `DELETE /auth/token` → 204

### 13.3 `GET /bootstrap`
Response: `{ "server_time", "posko": {...}, "items": [ItemResource], "stock": [{ "item_id", "available_qty" }], "latest_report": {...} | null, "incoming_pledges": [{ "uuid", "item_id", "qty", "status", "volunteer_name", "eta" }] }`

### 13.4 `POST /sync`
Request:
```json
{
  "device_id": "c0a8...",
  "client_sent_at": "2026-12-20T03:15:00Z",
  "reports": [{ "uuid": "...", "posko_id": 3, "dewasa": 40, "anak": 12, "balita": 6, "bayi": 3, "ibu_hamil": 2, "lansia": 5, "disabilitas": 1, "note": null, "recorded_at": "2026-12-20T03:10:00Z" }],
  "stock_movements": [{ "uuid": "...", "posko_id": 3, "item_id": 1, "type": "masuk", "qty": 200, "note": null, "recorded_at": "..." }],
  "pledge_confirmations": [{ "uuid": "...", "pledge_uuid": "...", "received_qty": 50, "recorded_at": "..." }]
}
```
Validasi: total item gabungan ≤ 100; semua uuid format UUID.
Response 200:
```json
{
  "server_time": "...",
  "accepted": ["uuid", "..."],
  "duplicates": ["uuid"],
  "rejected": [{ "uuid": "...", "code": "validation|forbidden|invalid_transition|clock_skew", "message": "..." }],
  "posko": { "id": 3, "status": "merah", "status_reason": "Air bersih cukup 0,4 hari" }
}
```
Catatan: `posko.status` di respons boleh merupakan status sebelum job recalculation selesai bila memakai queue; jika `QUEUE_CONNECTION=sync`, sudah terbaru.

### 13.5 `GET /ping` (publik) → `{ "ok": true, "server_time": "..." }`

### 13.6 `GET /map/poskos` (publik)
Query: `kabupaten?`, `status?`.
Response: `{ "generated_at", "summary": { "poskos", "refugees", "red", "stale" }, "data": [MapPoskoResource] }`
`MapPoskoResource`: `id, name, kabupaten, kecamatan, gampong, lat, lng, status, status_reason, total_refugees, last_report_at, needs_score, top_shortages: [{ item_name, unit, shortage_qty }] (maks 3)`.
Header `Cache-Control: public, max-age=5`.

## 14. Rute Web & Halaman

| Method | URI | Nama route | Akses | Halaman / aksi |
|---|---|---|---|---|
| GET | `/` | `map` | publik | Peta + daftar posko |
| GET | `/poskos/{posko}` | `poskos.show` | publik (terverifikasi) / koordinator (semua) | Detail posko |
| GET | `/poskos/create` | `poskos.create` | auth | Daftarkan posko |
| POST | `/poskos` | `poskos.store` | auth | Simpan posko + ubah role → petugas |
| GET | `/kebutuhan` | `needs.index` | publik (klaim butuh login) | Daftar kebutuhan lintas posko |
| POST | `/pledges` | `pledges.store` | relawan, koordinator | Klaim |
| GET | `/relawan/klaim` | `pledges.index` | relawan | Klaim saya |
| PATCH | `/pledges/{pledge}/status` | `pledges.status` | sesuai policy | Transisi status |
| GET | `/koordinator` | `coordinator.dashboard` | koordinator | Dashboard |
| GET | `/koordinator/verifikasi` | `coordinator.verification` | koordinator | Daftar posko belum terverifikasi |
| PATCH | `/koordinator/poskos/{posko}/verify` | `coordinator.poskos.verify` | koordinator | Verifikasi |
| PATCH | `/koordinator/poskos/{posko}/reject` | `coordinator.poskos.reject` | koordinator | Tolak |
| GET | `/posko-app` | `posko-app` | publik (login di dalam PWA) | Shell PWA |
| GET | `/sw.js` | `sw` | publik | Service worker |
| GET | `/tentang` | `about` | publik | Tentang |

Middleware role: buat middleware `role:koordinator` (atau pakai `can:` + Gate) — pilih satu, konsisten.
Setelah login web: redirect berdasarkan role (`koordinator` → `/koordinator`, `petugas` → `/posko-app`, `relawan` → `/kebutuhan`).

## 15. Desain UI

### 15.1 Prinsip
- **Kondisi darurat:** pengguna lelah dan terburu-buru. Teks besar, sedikit pilihan per layar, aksi utama selalu terlihat.
- **Status = warna + label + ikon** (jangan hanya warna).
- **Bahasa Indonesia sederhana**, hindari istilah teknis di UI ("menunggu sinyal", bukan "pending sync").

### 15.2 Token warna (Tailwind / CSS variables)

| Token | Hex | Pemakaian |
|---|---|---|
| `primary` | `#0f766e` (teal-700) | Aksi utama, header |
| `status-merah` | `#dc2626` | Kritis |
| `status-kuning` | `#d97706` | Waspada (amber-600; kuning murni kurang kontras) |
| `status-hijau` | `#16a34a` | Cukup |
| `status-abu` | `#6b7280` | Tidak melapor |

Sumber tunggal di FE: `resources/js/lib/status.ts` (`{ merah: { label: 'Kritis', color, icon: AlertTriangle }, ... }`).

### 15.3 Layar

| Layar | Catatan desain |
|---|---|
| Peta (`/`) | Desktop: peta 2/3 kiri, daftar 1/3 kanan. Mobile: peta penuh + bottom sheet daftar yang bisa ditarik. Ringkasan 3 angka di atas. |
| Detail posko | Header nama + badge status + "laporan terakhir X lalu". Kartu komposisi pengungsi (ikon per kategori). Tabel kebutuhan; baris dengan kekurangan diberi penekanan. Tombol "Bantu Penuhi" lengket di bawah (mobile). |
| Kebutuhan (`/kebutuhan`) | Kartu per kebutuhan: item, jumlah kurang (besar), posko, jarak/kecamatan, tombol "Klaim". |
| Klaim saya | Daftar dengan stepper status (diklaim → dikirim → diterima). |
| Dashboard koordinator | 6 kartu angka, tabel posko kritis, mini map. |
| PWA Home | Banner koneksi (hijau "Online" / abu "Offline — data disimpan di HP"), badge pending, 3 tombol besar: "Lapor Pengungsi", "Catat Stok", "Bantuan Masuk". Status posko terakhir dari server. |
| PWA Lapor | Input angka besar dengan tombol −/+ per kategori, total otomatis di bawah, tombol "Simpan" penuh lebar. |

### 15.4 Copywriting kunci
- Simpan offline: "Tersimpan di HP. Akan dikirim otomatis saat ada sinyal."
- Sinkron sukses: "Semua data terkirim."
- Gagal validasi server: "1 data perlu diperbaiki" → buka daftar.

## 16. Seed Data & Akun Demo

### 16.1 Akun (password dari `.env` `DEMO_PASSWORD`, default lokal `password`)

| Email | Role | Catatan |
|---|---|---|
| `koordinator@rakanposko.test` | koordinator | |
| `posko@rakanposko.test` | petugas | Mengelola posko demo utama "Posko Meunasah Gampong A" (nama final diisi tim) |
| `relawan@rakanposko.test` | relawan | |
| 11 akun `petugas{n}@rakanposko.test` | petugas | untuk posko seed lain |

### 16.2 Posko
- 12 posko terverifikasi + 2 belum terverifikasi.
- Lokasi: Kota Lhokseumawe (kecamatan Banda Sakti, Muara Dua, Muara Satu, Blang Mangat) dan Kabupaten Aceh Utara (mis. Lhoksukon, Langkahan, Tanah Jambo Aye, Matangkuli).
- Koordinat: **perkiraan** sekitar pusat kecamatan (titik acuan kasar: Lhokseumawe ≈ 5.18, 97.14; Lhoksukon ≈ 5.05, 97.32). Beri komentar `// TODO tim: ganti dengan koordinat posko/meunasah asli`. Jangan mengklaim koordinat ini akurat.
- Nama gampong: gunakan placeholder `Gampong Contoh 1..n` **kecuali** tim mengisi nama asli di `database/seeders/data/poskos.php`.
- Distribusi status saat seed: 3 merah, 1 tidak_melapor, 3 kuning, 5 hijau — agar peta langsung "hidup" saat demo.
- Posko demo utama dibuat **merah karena POPOK & MPASI** kurang (skenario demo §21).

### 16.3 Riwayat
- 2–4 laporan per posko dalam 3 hari terakhir.
- Pergerakan stok realistis per item.
- 5 pledge aktif (campuran `diklaim`, `dikirim`) + 6 `diterima` + 1 `batal`.
- Setelah seeding: jalankan recalculation untuk semua posko (`php artisan posko:recalculate` — buat command ini).

## 17. Pengujian

### 17.1 Perintah
```bash
php artisan test            # atau ./vendor/bin/pest
vendor/bin/pint --test
npm run lint && npm run types   # sesuaikan nama script di package.json starter kit
npm run build
```

### 17.2 Unit — `NeedCalculatorTest` (minimal skenario)
1. Posko belum terverifikasi → `belum_terverifikasi`.
2. Belum pernah lapor → `tidak_melapor`.
3. Laporan 25 jam lalu → `tidak_melapor`.
4. Total pengungsi 0 → `hijau`.
5. 100 orang, air tersedia 1000 L (0,67 hari) → `merah`, reason menyebut Air bersih.
6. 100 orang, air 3000 L (2 hari) → `kuning`.
7. 100 orang, semua item tinggi ≥ 3 hari → `hijau`.
8. `inTransit` membuat coverage ≥ 3 → tidak merah/kuning karena item tersebut.
9. Basis `bayi_balita` hanya menghitung bayi + balita.
10. Basis `non_bayi` mengecualikan bayi.
11. Item `sekali`: required = N × rate, tanpa horizon; coverage null.
12. Pembulatan: unit `pcs` dibulatkan ke atas; `liter` 1 desimal.
13. `shortage` tidak pernah negatif.
14. `needs_score` sesuai bobot prioritas.

### 17.3 Feature
- `SyncTest`: accept; **idempoten (kirim 2×)**; forbidden posko lain; clock skew; batch > 100 ditolak 422; pledge confirmation membuat stock movement; konfirmasi ganda = duplicate; transisi invalid = rejected.
- `PledgeFlowTest`: klaim > shortage ditolak; dua klaim paralel tidak melebihi shortage (simulasikan berurutan + cek lock logic); transisi valid/invalid; expire 48 jam via scheduler command.
- `MapApiTest`: hanya posko terverifikasi; struktur JSON; urutan; `top_shortages` maks 3.
- `CoordinatorTest`: hanya koordinator akses dashboard; verifikasi/tolak.
- `PoskoRegistrationTest`: user → petugas setelah daftar posko; posko tidak tampil sebelum verifikasi.
- `AuthTokenTest`: relawan ditolak 403; petugas dapat token + posko.

### 17.4 Manual (checklist sebelum submit)
- [ ] Chrome Android: install PWA, login, mode pesawat, buat laporan + stok + konfirmasi, matikan mode pesawat → terkirim, peta di laptop berubah ≤ 10 detik.
- [ ] Lighthouse PWA "installable" lulus pada `/posko-app`.
- [ ] Semua halaman di lebar 360 px.
- [ ] Clone repo bersih → ikuti README → aplikasi jalan.

## 18. Deployment

Kebutuhan hosting: PHP 8.4, ekstensi standar Laravel, MySQL 8 (atau PostgreSQL bila perlu — migrasi harus netral), **HTTPS**, cron untuk scheduler, worker queue (atau `QUEUE_CONNECTION=sync` sebagai fallback sederhana).

Opsi (tim memilih di minggu pertama, catat di `docs/DECISIONS.md`):
1. **VPS** (mis. kredit dari GitHub Student Developer Pack) + Nginx + PHP-FPM + Let's Encrypt. Paling fleksibel, perlu setup.
2. **PaaS yang mendukung PHP** (mis. Railway / Laravel Cloud / platform sejenis). Periksa batas paket gratis/kredit dan apakah instance tidur saat idle — instance yang tidur bisa membuat demo lambat di request pertama.

Checklist deploy:
```
APP_ENV=production  APP_DEBUG=false  APP_URL=https://...
php artisan migrate --force
php artisan db:seed --force          # hanya sekali / saat reset demo
php artisan optimize
npm ci && npm run build
* * * * * php /path/artisan schedule:run   # cron
php artisan queue:work --queue=default --tries=3   # supervisor / atau QUEUE_CONNECTION=sync
```

Buat command `php artisan demo:reset` (hanya `APP_ENV!=production` atau dengan flag `--force`) untuk mengembalikan data demo sebelum final.

## 19. Keamanan & Privasi

- Tidak menyimpan data pribadi pengungsi. Data petugas (nama, HP) hanya terlihat oleh koordinator.
- Policy: petugas hanya bisa menulis ke posko miliknya; relawan hanya mengubah pledge miliknya; koordinator semua.
- Rate limiting pada `/api/v1/auth/token` (5/menit per IP+email), `/sync`, `/map/poskos`.
- Token Sanctum: ability `posko-app`, expiry 30 hari, dicabut saat logout.
- Validasi angka dengan batas atas (mencegah input absurd yang merusak peta).
- `APP_DEBUG=false` di produksi; `.env` tidak di-commit; sediakan `.env.example` lengkap.
- CSRF bawaan untuk rute web; API memakai bearer token (tanpa cookie) untuk PWA.

## 20. Kriteria Penilaian Lomba → Fitur

| Kriteria (bobot) | Bukti di produk |
|---|---|
| Kesesuaian Tema & Problem Solving (20%, penyisihan) | §2 masalah P1–P3 dipetakan ke F1–F5; halaman Tentang |
| Fungsionalitas (30%, penyisihan & final) | F1–F5 tanpa error; checklist §17.4 |
| UI & UX (20%) | §15; responsif 360 px; status warna+label |
| Kualitas Kode (20% penyisihan, 10% final) | Struktur §9, controller tipis, enum, policy, resources, test §17, README lengkap |
| Kreativitas & Orisinalitas (10%) | Offline-first + perhitungan per kategori + klaim anti-dobel |
| Presentasi & Demo (20%, final) | Skenario §21 |
| Tanya Jawab teknis (20%, final) | §11, §12.4, `docs/LEARNING.md` |

## 21. Skenario Demo Final (10 menit + 5 menit tanya jawab)

| Menit | Aksi | Fitur |
|---|---|---|
| 0–2 | Pembukaan: arti "Rakan Posko", 3 masalah banjir Aceh 2025 | — |
| 2–3 | Arsitektur singkat | §8 |
| 3–4 | Peta: posko demo merah karena popok & MPASI kurang | F2, F3 |
| 4–6 | HP petugas: **matikan WiFi/data**, input laporan pengungsi baru (+bayi), muncul "menunggu sinyal". **Nyalakan** → terkirim → peta di laptop berubah | F1 |
| 6–8 | Relawan klaim popok → kebutuhan berkurang; tandai dikirim; petugas konfirmasi diterima → posko menjadi kuning/hijau | F4 |
| 8–9 | Dashboard koordinator: posko tidak melapor > 24 jam | F5 |
| 9–10 | Dampak & pengembangan | — |

Persiapan: `php artisan demo:reset` 30 menit sebelum final; HP sudah login & PWA terpasang; video cadangan siap diputar.

## 22. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Service worker + Laravel sulit dikonfigurasi | F1 gagal | Kerjakan di Minggu 0–1; fallback `injectManifest` manual; uji di build produksi |
| Hosting tidak mendukung queue/cron | Status tidak update | `QUEUE_CONNECTION=sync`; recalculation dipanggil langsung setelah sync |
| Server/internet gagal saat final | Demo gagal | Video cadangan; server lokal di laptop kedua |
| Angka `rate` dipertanyakan juri | Kredibilitas | `source_note` per item; validasi dengan narasumber; jujur menyebut asumsi |
| Scope creep | Fitur inti tidak selesai | Hanya kerjakan P1 setelah F1–F5 lulus checklist |
| Anggota tidak paham kode yang dibuat AI | Gagal tanya jawab | `docs/LEARNING.md` diperbarui tiap milestone; setiap anggota mereview PR anggota lain |

## 23. Pertanyaan Terbuka

- [ ] Nama asli posko/gampong & koordinat untuk seed (dari wawancara/pengalaman tim).
- [ ] Validasi angka `rate` item (narasumber: relawan banjir 2025 / BPBD).
- [ ] Pilihan hosting final.
- [ ] Nama & NIM anggota untuk proposal dan README.
