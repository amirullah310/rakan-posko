# DECISIONS — Rakan Posko

Catatan keputusan teknis (Architecture Decision Log). Tambahkan entri baru di atas. Format singkat: konteks → keputusan → alasan → konsekuensi.

---

## Template

### YYYY-MM-DD — Judul keputusan
- **Konteks:**
- **Keputusan:**
- **Alasan:**
- **Konsekuensi:**

---

## 2026-12-02 — Versi paket hasil scaffold
- **Konteks:** PRD menetapkan Laravel 13 + starter kit React; versi minor paket lain mengikuti scaffold.
- **Keputusan:** versi aktual hasil scaffold (T0.1):
  - PHP: 8.3.33 lokal (min 8.3; produksi disarankan 8.4)
  - Laravel: 13.45.0 (starter kit `laravel/react-starter-kit` cabang `main`)
  - Inertia (laravel / react): 3.8.0 / 3.11.0
  - Fortify / Sanctum: 1.44.0 / 4.5.0
  - React: 19.3.1 · TypeScript 5.9.3
  - Tailwind: 4.3.5
  - Vite: Vite+ (`@voidzero-dev/vite-plus-core` 8.3, bawaan starter kit; perintah `vp build` / `vp check`)
  - vite-plugin-pwa: **2.0.0** (PRD menyebut 1.x; 2.x adalah rilis terbaru yang terpasang, lihat entri di bawah)
  - dexie / dexie-react-hooks: 4.4.7 / 4.4.0
  - leaflet / react-leaflet: 1.9.4 / 5.0.0
  - zod: 4.6.7 · date-fns: 4.4.0
  - Pest: 4.7.8 (+ pest-plugin-laravel 4.1.0)
- **Alasan:** juri dan anggota tim perlu tahu versi pasti; agen tidak boleh mengubah versi tanpa catatan.

## 2026-12-02 — Scaffold memakai `composer create-project`, bukan `laravel new`
- **Konteks:** Laravel installer di mesin lokal versi 4.5.1, belum mengenal starter kit Laravel 13.
- **Keputusan:** `composer create-project laravel/react-starter-kit rakan-posko dev-main`, lalu `php artisan install:features` dengan semua fitur auth bawaan (registrasi, verifikasi email, 2FA, passkey, konfirmasi password). Starter kit `main` memakai PHPUnit, jadi Pest dipasang manual (`pestphp/pest`, `pestphp/pest-plugin-laravel`) — test bawaan berbentuk kelas tetap jalan di Pest.
- **Alasan:** mencoba membuang 2FA/passkey lewat installer meninggalkan file setengah terhapus; fitur bawaan lengkap adalah jalur yang diuji pembuat starter kit.
- **Konsekuensi:** halaman pengaturan keamanan (2FA, passkey) tetap ada. Tidak dipakai di demo, tidak mengganggu.

## 2026-12-02 — vite-plugin-pwa 2.x
- **Konteks:** PRD §7 menyebut 1.x (Workbox 7); `npm install` memasang 2.0.0.
- **Keputusan:** pakai 2.0.0 selama konfigurasi PRD §12.2 tetap berjalan (diuji di T0.7). Jika gagal, turunkan ke 1.x dan catat di sini.

## 2026-12-02 — Polling 10 detik, bukan WebSocket
- **Konteks:** peta harus berubah tanpa reload saat demo.
- **Keputusan:** polling `GET /api/v1/map/poskos` tiap 10 detik.
- **Alasan:** lebih sedikit komponen yang bisa gagal saat live demo; tidak butuh proses long-running di hosting.
- **Konsekuensi:** latensi maks ±10 detik; Reverb dipertimbangkan sebagai P1.

## 2026-12-02 — PWA petugas terpisah dari Inertia
- **Konteks:** halaman Inertia butuh server untuk setiap navigasi sehingga tidak bisa offline.
- **Keputusan:** aplikasi petugas posko = React SPA mandiri (`resources/js/posko-app/`) + API JSON + service worker.
- **Konsekuensi:** dua entry Vite; autentikasi PWA memakai token Sanctum, bukan sesi.

## 2026-12-02 — Laporan & stok append-only
- **Konteks:** beberapa perangkat bisa offline bersamaan.
- **Keputusan:** `posko_reports` dan `stock_movements` tidak pernah di-update/delete; stok = jumlah pergerakan; kondisi terkini = laporan dengan `recorded_at` terbesar.
- **Alasan:** menghilangkan konflik sinkronisasi tanpa algoritma merge.

## Hosting
- (diisi saat T0.6)

## 2026-12-02 — Transisi `diklaim → diterima` diizinkan
- **Konteks:** diagram PRD F4.3 hanya menggambar `dikirim → diterima`, tetapi PRD F1.7 dan §12.5 langkah 4 mengizinkan petugas mengonfirmasi klaim berstatus `diklaim` maupun `dikirim`.
- **Keputusan:** `PledgeStatus::canTransitionTo()` mengizinkan `diklaim → diterima`.
- **Alasan:** di lapangan relawan sering lupa menandai "dikirim"; bantuan yang sudah tiba tetap harus bisa dikonfirmasi petugas.

## 2026-12-02 — Konfigurasi service worker (hasil spike T0.7)
- **Konteks:** konfigurasi PRD §12.2 apa adanya menghasilkan `sw.js` yang tidak bisa ter-install: URL precache relatif (`assets/x.js` → `/assets/x.js`, padahal file ada di `/build/assets/`), runtime Workbox dimuat lewat `importScripts('./workbox-*.js')` yang salah alamat, dan plugin otomatis mem-precache `manifest.webmanifest` relatif terhadap `/sw.js` (404 → instalasi gagal).
- **Keputusan:**
  - `workbox.modifyURLPrefix: { '': '/build/' }` agar semua aset precache mengarah ke `/build/...`.
  - `workbox.inlineWorkboxRuntime: true` agar runtime Workbox menyatu di `sw.js`.
  - Manifest disajikan dari root `/manifest.webmanifest` oleh `ServiceWorkerController::manifest` (pola sama dengan `/sw.js`), dan `posko-app.blade.php` menautkan ke alamat itu (PRD menulis `/build/manifest.webmanifest`).
  - Tetap memakai `generateSW` + vite-plugin-pwa 2.0.0; `injectManifest` tidak diperlukan.
- **Bukti:** uji headless (Edge + puppeteer-core, di luar repo): setelah `npm run build` + `php artisan serve`, SW aktif dan mengontrol halaman, 43 entri ter-precache, lalu mode offline + reload → `/posko-app` tetap tampil dan data Dexie tetap ada ("2 data menunggu sinyal").
- **Konsekuensi:** precache memuat semua aset build (±960 KB, termasuk halaman Inertia). Bundle awal PWA sendiri 98 KB gzip (target ≤ 250 KB). Bisa dipersempit nanti bila perlu.

## 2026-12-02 — Gaya badge status: latar lembut + teks gelap
- **Konteks:** PRD §15.2 memberi warna status; NF5 mensyaratkan kontras teks ≥ 4.5:1. Teks putih di atas `#d97706` (kuning) dan `#16a34a` (hijau) hanya ±3:1.
- **Keputusan:** badge memakai latar lembut (mis. `bg-amber-50`) + teks gelap (`text-amber-900`) + garis tepi warna status. Warna hex PRD tetap dipakai untuk marker peta dan garis tepi. Semua di `resources/js/lib/status.ts`.
- **Alasan:** lolos aksesibilitas tanpa mengubah identitas warna status.

## 2026-12-02 — Detail aturan NeedCalculator
- **Unit bulat:** daftar PRD §11.3 ditambah `pack` (pembalut), karena satu pack tidak bisa dipecah.
- **Pembulatan:** `ceil(round(qty, 6))` untuk unit bulat agar galat floating point (10 × 0,2 = 2,0000000000000004) tidak membulatkan ke 3.
- **Batas 24 jam:** laporan tepat 24 jam masih dianggap segar; `tidak_melapor` hanya jika lebih dari 24 jam (PRD: "> 24 jam").
- **Alasan kuning untuk item sekali:** "{nama} kurang {qty} {unit}" (PRD hanya memberi contoh untuk item harian).
- **Alasan merah/kuning:** memakai item harian dengan cakupan terendah.
- **Kebutuhan tetap dihitung** walau posko belum terverifikasi atau belum pernah lapor (kebutuhan 0), agar tabel `posko_needs` selalu lengkap.

## 2026-12-02 — Data seed posko demo
- **Petugas tambahan 13, bukan 11:** PRD §16.1 menyebut 11 akun `petugas{n}`, tetapi §16.2 butuh 13 posko selain posko utama (11 terverifikasi + 2 belum). `petugas12`/`petugas13` mengelola 2 posko belum terverifikasi.
- **Relawan kedua** `relawan2@rakanposko.test` ("Komunitas Relawan Kampus") agar daftar klaim tidak berasal dari satu orang saja.
- **Data posko di `database/seeders/data/poskos.php`:** nama "Gampong Contoh n" dan koordinat perkiraan di sekitar pusat kecamatan — TODO tim ganti dengan data asli.
- **Stok deterministik per skenario** (cukup X hari) sehingga distribusi status selalu 3 merah / 1 tidak_melapor / 3 kuning / 5 hijau (dijaga oleh test). Klaim aktif sengaja di item non-prioritas-tinggi agar tidak mengubah status seed.

## 2026-12-02 — Validasi sinkronisasi dua lapis
- **Konteks:** PRD §13.4 meminta validasi request, tetapi satu record salah tidak boleh membuat seluruh antrean HP tertahan.
- **Keputusan:** `SyncRequest` hanya memvalidasi bentuk batch (device_id, uuid valid, total ≤ 100) → 422 bila rusak. Isi tiap record divalidasi di `SyncService`; record salah masuk `rejected` (`validation`/`forbidden`/`clock_skew`) sementara record lain tetap diterima.
- **Konsekuensi:** PWA menandai record `rejected` sebagai "perlu diperbaiki" dan sisanya `synced`.

## 2026-12-02 — Halaman peta publik
- **Nama rute `/` tetap `home`** (PRD §14 menyebut `map`): starter kit memakai `route('home')` untuk logo halaman auth serta redirect setelah logout/hapus akun. Halaman `welcome` bawaan dihapus; `/` kini merender `map/index`.
- **Tanpa controller:** `Route::inertia('/', 'map/index')` cukup karena data diambil klien dari `GET /api/v1/map/poskos` (satu sumber data untuk load awal dan polling).
- **`CircleMarker` alih-alih ikon gambar Leaflet:** warna berubah langsung tanpa aset PNG marker (yang sering rusak di bundler) dan tetap ringan.
- **Bottom sheet sederhana** (3 posisi: intip/setengah/penuh; ketuk atau tarik pada pegangan) — tanpa paket tambahan.
- **Layout publik** `layouts/public-layout.tsx` untuk halaman pengunjung (`map/*`, nanti detail posko, kebutuhan, tentang).

## 2026-12-02 — Halaman detail posko
- **Akses lewat `PoskoPolicy::view`:** publik hanya posko terverifikasi (403 untuk yang belum/ditolak); koordinator & petugas pemilik bisa melihat semuanya. Kontak petugas hanya dikirim ke pengguna yang lolos `verify` (koordinator).
- **Resource dikirim sebagai prop Inertia dengan `->resolve()`**: tanpa itu Inertia membungkus hasilnya dalam `data`.
- **Auto-refresh 10 detik dengan `usePoll` Inertia** (hanya prop `posko`), agar detail ikut berubah saat demo seperti peta.
- **Klik daftar → detail; klik marker → popup + "Lihat detail"** (PRD F3.3 AC1). Tombol "Bantu Penuhi" menunggu form klaim (T2.5).
- **Label kategori pengungsi** dipindah ke `resources/js/lib/refugees.ts` agar dipakai PWA & web tanpa menarik `zod` ke halaman web.

## 2026-12-02 — PledgeService
- **Hitung ulang kebutuhan di dalam transaksi klaim** (bukan lewat job setelah commit): klaim kedua yang menunggu `lockForUpdate` langsung membaca kekurangan yang sudah dikurangi klaim pertama. Di SQLite (lokal/test) penulisan memang berurutan; di MySQL lock baris `posko_needs` yang menjaga.
- **`InvalidPledgeTransition` turunan `ValidationException`**: otomatis 422 di API dan pesan error di form web, tanpa handler khusus. Pesan: "Perubahan status tidak valid".
- **Penerimaan membuat `stock_movements` tipe `masuk`** dengan `pledge_id` (append-only). `uuid` bisa datang dari HP (konfirmasi offline) agar idempoten.
- **Alasan batal otomatis:** pemilik klaim → `relawan`, pengguna lain (koordinator) → `koordinator`, sistem → `kedaluwarsa`.
- **Kedaluwarsa memakai `updated_at`** ("tanpa update > 48 jam", PRD F4.3 AC3), hanya untuk status `diklaim`.
- **Tanggal model bertipe `CarbonImmutable`** di PHPDoc, sesuai `Date::use(CarbonImmutable::class)`.

## 2026-12-02 — Rute web klaim
- **Otorisasi per status tujuan:** `PledgeStatus::requiredAbility()` memetakan `dikirim → markShipped`, `diterima → confirmReceived`, `batal → cancel`. Form Request memakainya untuk otorisasi, `PledgeResource` untuk `allowed_transitions` (tombol yang tampil) — satu sumber aturan.
- **Status tujuan tidak dikenal/`diklaim` → 422**, bukan 403: itu kesalahan input, bukan soal hak akses.
- **qty minimal 1 dengan maksimal 1 desimal** (PRD F4.2 AC1: 1 ≤ qty ≤ kurang).
- **Halaman "Klaim saya" dibuat sekarang** (bagian T2.5) karena test Inertia mewajibkan halaman ada (`ensure_pages_exist`).

## 2026-12-02 — Konfirmasi bantuan lewat sync
- **Lewat `PledgeService::transition`**, bukan kode terpisah: aturan state machine, `pledge_events`, stok masuk, dan hitung ulang sama persis dengan konfirmasi di web.
- **uuid konfirmasi = uuid stock movement** → kiriman ulang = `duplicates`. Konfirmasi kedua dengan uuid baru untuk klaim yang sudah diterima → `invalid_transition` (tidak menambah stok dua kali).
- **`received_qty` harus > 0** di sync. Barang tidak datang = klaim dibatalkan, bukan "diterima 0".
- **`received_at` = waktu konfirmasi di HP** (`recorded_at`), `synced_at` stok = waktu tiba di server.

## 2026-12-02 — Halaman kebutuhan & form klaim
- **`canClaim` dikirim server** (hasil `PledgePolicy::create`) ke `/kebutuhan` dan detail posko; frontend tidak memeriksa role. Tamu melihat "Masuk untuk klaim".
- **Satu komponen `ClaimDialog`** dipakai di `/kebutuhan` dan detail posko (tombol "Bantu" per barang). Di HP, detail posko punya tombol lengket "Bantu Penuhi" → `/kebutuhan?posko={id}`.
- **Perkiraan tiba dikirim sebagai UTC ISO** (`datetime-local` tidak punya zona waktu; tanpa konversi server salah 7 jam).
- **Urutan status di SQL memakai binding** (`CASE poskos.status WHEN ? THEN ?`) dari `PoskoStatus::sortOrder()`, bukan string yang disambung.
- **Header publik di 360 px:** label "Klaim saya" → "Klaim", tombol dasbor hanya ikon (teks tetap ada untuk pembaca layar). Peta diberi `isolate` agar z-index Leaflet tidak bocor, sehingga header cukup `z-40` dan dialog tampil di atasnya.

## 2026-12-02 — Koordinator
- **Satu mekanisme otorisasi:** grup rute `/koordinator` memakai middleware `can:coordinate` (Gate), verifikasi/tolak memakai `PoskoPolicy::verify` — tidak ada middleware `role:` terpisah (PRD §14: "pilih satu, konsisten").
- **`auth.can` dibagikan ke semua halaman** (`coordinate`, `claim`, `usePoskoApp`) untuk menampilkan menu samping; frontend tidak memeriksa role.
- **Halaman koordinator memakai layout sidebar** starter kit (alat kerja, banyak menu); halaman pengunjung/relawan memakai header publik yang ringkas.
- **Verifikasi/tolak hanya untuk posko yang masih menunggu**; verifikasi langsung menghitung ulang status (dari "belum terverifikasi" ke merah/kuning/hijau) sehingga peta berubah seketika. Tolak = hapus lunak `rejected_at`.
- **Riwayat laporan (10) & stok (20)** dikirim ke detail posko hanya bila pengguna lolos `PoskoPolicy::verify` (F5.3).
- **Angka dashboard** memakai warna teks; status (kritis/tidak melapor) ditandai ikon + label + garis tepi, bukan warna angka.

## 2026-12-02 — Daftarkan Posko & redirect setelah login
- **Hanya relawan tanpa posko yang boleh mendaftarkan posko** (`PoskoPolicy::create`): satu petugas = satu posko; koordinator tidak mendaftar agar perannya tidak berubah.
- **Jumlah awal pengungsi disimpan sebagai laporan pertama** (`posko_reports`, append-only), bukan kolom di `poskos`. Kebutuhan langsung dihitung `NeedCalculator`, sehingga posko punya status merah/kuning/hijau begitu diverifikasi.
- **Satu transaksi di `RegisterPosko`**: buat posko → laporan pertama → role menjadi `petugas` (+ nomor HP) → hitung ulang. Tidak ada posko tanpa petugas atau sebaliknya.
- **Nomor HP wajib saat mendaftarkan posko bila akun belum punya** (koordinator perlu menghubungi pengaju); saat registrasi relawan hanya opsional. Format Indonesia `08…`/`628…`/`+628…`.
- **Titik lokasi dibatasi kotak wilayah Indonesia** (lat −11…6,5; lng 94…141,5) untuk menangkap salah ketuk; koordinator tetap memeriksa titik lewat tautan OpenStreetMap.
- **`/dashboard` (Fortify `home`) menjadi pengalih berdasarkan hak akses**: koordinator → `/koordinator`, petugas → `/posko-app` (lewat `Inertia::location` karena PWA bukan halaman Inertia), relawan → `/kebutuhan`. Redirect "intended" Fortify tetap diutamakan. Halaman dasbor kosong bawaan starter kit dihapus.
- **Relawan tidak punya dasbor**: tombol di header publik menjadi "Akun" (pengaturan + keluar).
- **Pesan validasi Bahasa Indonesia** ditulis sendiri di `lang/id/*.php` (bukan paket tambahan); `APP_LOCALE=id` sudah diset sejak awal tetapi berkas terjemahannya belum ada.

## 2026-12-02 — Halaman Tentang
- **Standar kebutuhan diambil langsung dari tabel `items`** (`AboutController` + `ItemStandardResource`), bukan ditulis ulang di frontend: angka yang dijelaskan ke juri selalu sama dengan angka yang dihitung `NeedCalculator`. Item ber-`source_note` "ASUMSI" diberi label "Perkiraan".
- **Pemberitahuan data contoh wajib tampil di bagian atas**: nama posko/gampong, titik, jumlah pengungsi, stok, klaim, dan akun adalah fiktif; kabupaten/kecamatan memakai nama wilayah sebenarnya dengan titik perkiraan kasar.
- **Di HP, "Tentang" tidak masuk menu header** (tidak muat di 360 px); tautannya ada di bawah daftar posko pada peta. Di layar lebar & sidebar tetap ada di menu.

## 2026-12-03 — Tanpa email untuk versi lomba
- **Verifikasi email & lupa kata sandi dimatikan** (`config/fortify.php`, `User` tidak lagi `MustVerifyEmail`). Belum ada layanan pengirim email; tanpa ini akun baru tertahan di "verifikasi email" dan juri tidak bisa mencoba alur relawan. Middleware `verified` dibiarkan di rute (tidak berpengaruh) agar fitur mudah dinyalakan lagi: aktifkan dua baris di `config/fortify.php` + `implements MustVerifyEmail` + konfigurasi `MAIL_*`.
- **Test bawaan starter kit untuk kedua fitur itu otomatis dilewati** (`skipUnlessFortifyHas`), bukan dihapus.
- **Registrasi menyetel role `relawan` secara eksplisit**, tidak bergantung pada nilai default kolom.

## 2026-12-03 — Hapus akun tidak boleh menghapus riwayat
- **Bug yang ditemukan:** FK `reported_by`, `recorded_by`, `volunteer_id`, `sync_batches.user_id` memakai `cascadeOnDelete`, sehingga menghapus akun ikut menghapus laporan, stok, dan klaim (melanggar append-only).
- **Perbaikan dua lapis:** FK diganti `restrictOnDelete` (database menolak) dan Gate `delete-account` hanya mengizinkan akun tanpa riwayat (`User::hasActivityHistory`), bukan koordinator. Halaman profil menjelaskan alasannya alih-alih menampilkan tombol yang pasti gagal.

## 2026-12-03 — Mode demo & `demo:reset`
- **`DEMO_MODE=true`** menampilkan akun demo (fiktif) + kata sandinya di halaman masuk web dan tombol "isi akun petugas demo" di PWA. Matikan untuk pemakaian sungguhan. Daftar akun ada di satu tempat: `App\Support\DemoAccounts` (dipakai seeder & halaman masuk).
- **`demo:reset` tidak memakai `migrate:fresh`:** hanya mengosongkan tabel data posko (TRUNCATE agar ID kembali dari 1) dan menghapus akun uji coba (bukan `@rakanposko.test`). Akun demo dan token API tetap ada sehingga HP petugas yang sudah login & memasang PWA tidak perlu login ulang sebelum final (PRD §21). Di `production` wajib `--force`.

## 2026-12-03 — Identitas visual & kerapian
- **Logo:** pin lokasi berisi tenda posko, satu path SVG yang sama untuk logo web, favicon, dan ikon PWA (termasuk maskable dengan zona aman).
- **Pengantar di atas peta** untuk pengunjung yang belum masuk, bisa ditutup (disimpan di `localStorage`).
- **Semua halaman auth & pengaturan berbahasa Indonesia**, termasuk 2FA dan passkey. Kedua fitur keamanan bawaan starter kit dipertahankan (bermanfaat untuk akun koordinator) daripada dihapus dengan risiko merusak model & migrasi.
- **File starter kit yang tidak dipakai dihapus** (layout header alternatif, layout auth split/card, `placeholder-pattern`) agar kode yang dinilai hanya kode yang berjalan.

## 2026-12-03 — Penyimpanan persistent di PWA
- **PWA memanggil `navigator.storage.persist()` setelah login.** Tanpa ini browser boleh menghapus IndexedDB saat memori HP hampir penuh, sehingga data "menunggu sinyal" bisa hilang diam-diam. Hasilnya tidak diwajibkan (browser boleh menolak); pengamanan utama tetap jumlah "menunggu sinyal" yang selalu terlihat.

## 2026-12-03 — Paket aset visual tim
- **Dipakai:** simbol logo (favicon, ikon PWA, header), 12 ikon barang (per `items.code`), 7 ikon kategori pengungsi, 5 penanda peta per status, ikon koneksi & operasional (PWA, dasbor, Tentang), ilustrasi (Tentang, pengantar peta, keadaan kosong, daftarkan posko), latar (Tentang, halaman masuk), ornamen kaki bukit.
- **Tidak dipakai dulu:** ikon lapangan (perahu, jembatan, radio, dll.), sebagian ikon operasional (dapur umum, jadwal, rute, titik kumpul, …), pola, logo bertumpuk/tinta, latar `gampong-pagi` & `posko-senja`, ilustrasi `dapur-bersama`: belum ada fitur yang cocok di PRD §4.1–4.2. Yang tidak dipakai tidak disalin ke repo.
- **Ukuran:** WebP diperkecil (ilustrasi lebar 960 px, latar 1600 px; 50–190 KB per gambar). Master PNG (±2,5 MB/berkas) dan zip asli **tidak di-commit** (`.gitignore`).
- **Offline:** SVG ikon PWA ikut di-precache service worker (pola `svg` sudah ada di `globPatterns`), sedangkan WebP tidak, sehingga ilustrasi besar tidak membebani unduhan awal HP petugas. PWA tidak memakai ilustrasi WebP.
- **Penanda peta** menggantikan `CircleMarker`: warna sama dengan `POSKO_STATUS.color`, ditambah simbol berbeda per status (tetap terbaca oleh pengguna buta warna) dan bisa difokus dengan keyboard.
- **API resource menambah `item_code` / `item.code`** agar frontend bisa memilih ikon barang tanpa mencocokkan nama.

## 2026-12-03 — Halaman depan, tipografi, dan fitur pendukung
- **Halaman depan di `/`, peta pindah ke `/peta`** (nama rute `map`). Juri dan pengunjung pertama perlu tahu masalah & cara kerja sebelum melihat peta; pengantar di atas peta (localStorage) dihapus karena isinya pindah ke halaman depan. Nama rute `home` tetap dipakai starter kit (redirect logout).
- **Halaman depan memakai data nyata** (`LandingController` memakai ulang `MapQuery`, `NeedsQuery`, `CoordinatorDashboard`), bukan angka karangan. Nomor telepon petugas tidak ikut dikirim.
- **Tipografi: Instrument Serif** (lisensi OFL, dimuat lewat Bunny Fonts) untuk judul, Instrument Sans untuk teks. Latar putih bersih; aksen teal & navy diambil dari paket aset visual tim. Label kecil hiasan (eyebrow, kapsul "pill") sengaja tidak dipakai agar tampilan tidak generik. Gaya tata letak (judul serif besar di atas lanskap, header kapsul mengambang, kartu pratinjau yang menumpuk hero) terinspirasi referensi desain; seluruh isi, ilustrasi, dan merek milik tim (sesuai guidebook: template/gaya boleh, menyalin karya peserta lain tidak).
- **Saring peta di klien** (status & kabupaten): data ≤ ratusan posko sudah dikirim utuh tiap 10 detik, jadi tidak perlu endpoint baru.
- **Bagikan ke WhatsApp:** memakai `navigator.share` bila ada, selain itu `wa.me/?text=`. Hanya data publik (tanpa kontak petugas). Relawan di Aceh berkoordinasi lewat grup WhatsApp.
- **Rekap CSV koordinator:** pemisah `;` + BOM UTF-8 karena Excel berbahasa Indonesia memakai koma sebagai desimal. Sel berawalan `= + - @` diberi `'` untuk mencegah *CSV injection* (nama posko diisi pengguna). Tanpa paket tambahan (`fputcsv` bawaan PHP).
- **Latar `gampong-pagi` & `posko-senja` kini dipakai** (hero & bagian mode offline).

## 2026-12-03 — Latar & aset visual lebih banyak
- **Hero tanpa lapisan putih:** judul dipindah ke kiri atas, di area langit pagi yang terang pada lukisan, sehingga gambar tampil jernih dan teks navy tetap kontras. Pita ajakan memakai `bukit-seusai-hujan` dengan teks di area awan.
- **Pola dari paket aset** (`bulir-padi`, `arus-sungai`, `jalur-relawan`, `perkemahan`, `kontur-bukit`, `anyam-geometris`) dipakai sebagai latar pita lewat komponen `PatternBand`: kepala halaman Kebutuhan, Klaim saya, detail posko, dasbor koordinator, bagian "cara kerja", dan footer. SVG kecil diulang dengan CSS, jadi ringan.
- **Ikon tambahan:** ikon lapangan (jembatan, radio) untuk tiga masalah, ikon peran (petugas, relawan, koordinator), ringkasan wilayah, saring peta, dokumen rekap.
- **Tetap tidak dipakai:** ilustrasi `dapur-bersama` (gaya gambarnya berbeda dari ilustrasi lain) dan ikon yang belum punya fitur.
- **Hero diganti `serah-terima-posko`** (percobaan, gambar dari tim): relawan, tenda, dan rumah panggung langsung menceritakan koordinasi bantuan. Langitnya biru pekat, jadi judul memakai teks putih (aksen pasir `#ffd494`) di tengah; kartu ringkasan hanya menumpuk sedikit agar orang di gambar tidak tertutup. `gampong-pagi` dibiarkan di repo bila ingin kembali.

## 2026-12-03 — Seri Gotong Royong di branch development
- **Branch:** `main` menyimpan tampilan "gampong pagi" yang stabil; `development` memakai seri aset Gotong Royong (paket aset tim). Perbaikan alur (mis. halaman akun aktif) dibawa ke keduanya.
- **Logo "Lingkar Rakan":** tiga orang (hijau, biru, oranye) bergandengan membentuk lingkaran, sesuai arti *rakan* (kawan). Simbol di web memakai komponen `AppLogoIcon` tanpa latar (di footer navy memakai versi negatif krem satu warna); favicon dan ikon PWA dibuat dari `ikon-aplikasi.svg` paket logo (versi *maskable* diperkecil agar masuk zona aman).
- **Palet mengikuti logo & ilustrasi:** ultramarine `#234fd5` sebagai warna utama (serasi dengan langit lukisan; teks putih ≥ 4.5:1), tombol utama hero memakai emas karena berada di atas langit biru; hijau hutan `#087a69` tetap di logo, oranye `#f46c3d`, emas `#ffd049`, aqua `#16bac3`, navy `#19284f`. Permukaan lembut (pill menu aktif, ubin ikon, header tabel) memakai biru muda `#e9effd` yang senada dengan warna utama; krem hanya di logo, ikon aplikasi, dan isian ikon (nuansa krem pada latar terlihat pudar di samping ilustrasi yang cerah). Pita "Cara kerja" berlatar putih. Warna status (merah/kuning/hijau/abu) tidak diubah karena punya arti tetap.
- **Tanpa pola berulang:** latar kepala halaman memakai gambar adegan + kartu judul (`PageBanner`), pita lain memakai warna polos.
- **Teks tidak menimpa ilustrasi:** di hero dan pita ajakan, teks diletakkan di "langit" polos berwarna sama dengan langit lukisan, lalu lukisan ditambatkan di bawahnya. Di layar lebar lukisan tampil utuh (rasio 2:1, tidak dipotong); tepi atasnya dipudarkan dengan `mask-image` agar dedaunan tidak terlihat terpotong (bukan lapisan putih). Tata letak hero mengikuti versi `main`: kartu ringkasan menumpuk bagian bawah hero.
- **Ikon:** ikon yang punya padanan memakai set Gotong Royong (mis. galon untuk air bersih, troli boks untuk stok, pikap untuk bantuan masuk, buku serah terima). Ikon tanpa padanan (barang bantuan, kelompok pengungsi, status koneksi, penanda peta) diwarnai ulang ke palet yang sama agar satu gaya.
- **Ranting daun di pojok kanan atas `dermaga-pagi` dihapus** (diisi langit, retouch oleh tim dengan OpenCV) karena tepi atas lukisan menyambung ke langit polos hero; ranting yang terpotong tepi terlihat seperti gambar terpotong. Latar hero di layar lebar memakai gradasi yang mengikuti warna baris atas lukisan. Berkas asli tetap ada di paket aset.
- **Warna status ikut palet tanpa mengubah maknanya:** hijau "cukup" memakai hijau hutan `#087a69` (bukan lagi warna utama, jadi tidak tertukar dengan tombol) dan abu "tidak melapor" memakai abu kebiruan `#6b7394`; merah dan kuning tetap karena paling mudah dikenali di peta. Penanda peta, lencana, dan aplikasi petugas memakai token yang sama.
- **Pita ajakan bergabung dihapus** dari beranda: ajakannya sudah ada di tombol hero ("Bantu penuhi kebutuhan") dan bagian kebutuhan mendesak, jadi halaman lebih ringkas. **Footer** dirapikan: blok navy polos tanpa pembatas bergelombang.
- **Aset seri lama dihapus dari branch ini** (latar, ilustrasi, ornamen, dan ikon yang tidak dipakai lagi); `main` tetap menyimpannya. Halaman Tentang memakai `teras-meunasah`, garis perjalanan di "Cara kerja" diwarnai ulang ke palet.

## 2026-12-14 — Sumber angka beras

Angka beras 0,4 kg per orang per hari kini bersumber resmi: Peraturan Menteri Sosial Nomor 22 Tahun 2019, Pasal 11 (indeks bantuan beras 400 gram per orang per hari selama masa tanggap darurat bencana). `source_note` di `ItemSeeder` dan tabel PRD §11.6 diperbarui. Angka barang lain selain air bersih (Sphere) dan beras tetap ditandai ASUMSI karena belum ada sumber resmi yang sesuai.
