# LEARNING — Catatan Belajar Tim

Tujuan file ini: memastikan **ketiga anggota tim paham setiap bagian kode** sebelum tanya jawab juri (20% nilai final). Diperbarui di akhir setiap milestone oleh agen AI atau anggota tim, dalam Bahasa Indonesia sederhana.

Format per milestone:
- **Apa yang dibuat**
- **Kenapa dibuat begini** (alternatif yang ditolak)
- **File penting** (path + satu kalimat fungsinya)
- **Pertanyaan juri yang mungkin + jawaban**

---

## Bank Pertanyaan Juri (dengan jawaban)

1. **Apa bedanya Rakan Posko dengan aplikasi bencana yang sudah ada?** — Tiga hal dalam satu aplikasi: (a) aplikasi petugas tetap bisa dipakai **tanpa sinyal**; (b) kebutuhan dihitung otomatis dari **jumlah pengungsi per kategori** (bayi, balita, ibu hamil, lansia), bukan per KK; (c) klaim relawan **langsung mengurangi kekurangan** di peta, sehingga bantuan tidak menumpuk di satu posko. Kami tidak mengklaim lebih baik dari semua aplikasi. Fokus kami adalah tiga masalah yang terlihat saat banjir Aceh 2025.
2. **Bagaimana kalau dua HP mengirim data posko yang sama saat offline?**
   - Setiap data punya `uuid` buatan HP. Kiriman ulang dari HP yang sama diabaikan (idempoten).
   - Data dari dua HP berbeda tidak saling menimpa, karena laporan dan stok bersifat **append-only** (hanya ditambah, tidak diubah):
     - stok = jumlah semua pergerakan;
     - laporan "terkini" = laporan dengan `recorded_at` terbesar, yaitu waktu kejadian, bukan waktu tiba di server.
   - Jadi urutan kedatangan data tidak mengubah hasil akhir.
3. **Kenapa tidak memakai Firebase/realtime database saja?** — Data kami saling terhubung (posko, barang, klaim, stok) dan butuh aturan bisnis di server:
   - klaim tidak boleh melebihi kekurangan (transaksi + `lockForUpdate`);
   - hak akses per peran;
   - perhitungan kebutuhan di satu tempat.

   Laravel + database SQL memberi semua itu tanpa terikat satu vendor. Fitur offline kami buat sendiri dengan IndexedDB + antrean sinkron yang sederhana, sehingga mudah dijelaskan.
4. **Dari mana angka kebutuhan per orang per hari?** — Air bersih 15 L/orang/hari diambil dari standar minimum **Sphere**. Angka lain masih **ASUMSI** dan ditandai jelas: di kolom `source_note` tabel `items` dan dengan label "Perkiraan" di halaman Tentang. Angka disimpan di database, bukan di kode, jadi bisa diganti tanpa mengubah program setelah divalidasi BPBD/Dinsos.
5. **Bagaimana mencegah klaim palsu atau klaim melebihi kebutuhan?**
   - Jumlah klaim dicek ulang di server, di dalam transaksi dengan `lockForUpdate`. Dua relawan yang menekan tombol bersamaan tidak bisa melebihi kekurangan.
   - Klaim berstatus "diklaim" yang tidak bergerak selama 48 jam dibatalkan otomatis (`pledges:expire`), sehingga kekurangan muncul lagi di peta.
   - Stok baru bertambah setelah **petugas posko** mengonfirmasi "diterima", bukan saat relawan mengaku sudah mengirim.
6. **Bagaimana jika jam di HP petugas salah?** — Server menolak data yang waktunya lebih dari 10 menit **di masa depan** dibanding jam server. Data itu muncul di daftar "perlu diperbaiki" dengan pesan "Periksa jam HP". Waktu disimpan dalam UTC dan ditampilkan dalam WIB.
7. **Bagaimana jika HP hilang atau kehabisan baterai sebelum data terkirim?** — Data yang belum terkirim tersimpan di IndexedDB HP itu. Data akan terkirim begitu HP menyala lagi dan dapat sinyal. Jika HP hilang, data yang belum terkirim ikut hilang. Batasan ini kami akui terus terang. Karena itu aplikasi selalu menampilkan jumlah data "menunggu sinyal", agar petugas tahu. Aplikasi juga meminta penyimpanan *persistent* ke browser agar data tidak dihapus saat memori HP penuh.
8. **Kenapa status memperhitungkan bantuan yang masih di perjalanan?** — Agar posko yang bantuannya sudah dijanjikan tidak terus tampil merah dan menarik kiriman berlebih. Status menggambarkan kondisi *setelah* bantuan yang sudah diklaim tiba. Supaya tetap transparan, detail posko memisahkan kolom *tersedia* dan *sedang dikirim*.
9. **Bagaimana keamanan token di HP?**
   - PWA memakai token Sanctum yang hanya punya izin `posko-app`. Token berlaku 30 hari dan disimpan di IndexedDB.
   - Login untuk mendapatkan token dibatasi 5 kali per menit.
   - Tombol Keluar mencabut token: server menghapusnya.
   - Policy membatasi petugas hanya bisa menulis ke posko miliknya, jadi token yang bocor tidak bisa mengubah posko lain.
10. **Kenapa polling, bukan WebSocket?** — Polling lebih sederhana dan jalan di hosting biasa tanpa server tambahan. Interval 10 detik sudah cukup untuk koordinasi bantuan. API peta hanya membaca hasil hitungan yang sudah disimpan (sekitar 160 ms untuk 200 posko), dan polling berhenti saat tab tidak terlihat. WebSocket (Laravel Reverb) masuk daftar pengembangan berikutnya.
11. **Bagaimana aplikasi ini bisa dipakai BPBD sungguhan? Apa yang kurang?**
    - data posko dan wilayah asli;
    - validasi angka kebutuhan yang masih ASUMSI;
    - layanan email/SMS (verifikasi akun dan lupa kata sandi sengaja dimatikan di versi lomba);
    - lebih dari satu petugas per posko;
    - hosting resmi dan audit keamanan;
    - pelatihan petugas.

    Aturan bisnis sudah terpisah dari tampilan, jadi tambahan di atas tidak mengubah inti aplikasi.
12. **Kenapa tidak ada susu formula di katalog?** — Pedoman pemberian makan bayi saat darurat menganjurkan perlindungan ASI dan tidak membagikan susu formula secara umum tanpa penilaian tenaga kesehatan. Kebutuhan bayi diwakili popok, dan kebutuhan balita diwakili MPASI.
13. **Bagaimana menjamin data pengungsi tidak bocor?** — Kami **tidak menyimpan data pribadi pengungsi** sama sekali, hanya jumlah per kategori. Data pribadi yang ada hanya nama dan nomor HP petugas/relawan, dan nomor HP petugas hanya terlihat oleh koordinator. Hak akses diatur oleh Policy/Gate di server, bukan di tampilan.
14. **Berapa lama data tersimpan offline di HP?** — Sampai berhasil terkirim. Aplikasi tidak memberi batas waktu. Data hanya hilang jika pengguna menghapus data browser atau aplikasi. Token login berlaku 30 hari. Jika token kedaluwarsa, antrean tetap tersimpan dan akan terkirim setelah petugas login lagi.
15. **Bagian mana yang paling sulit dan bagaimana menyelesaikannya?** — Sinkronisasi offline. Data dari banyak HP bisa datang terlambat, berulang, dan tidak berurutan. Kami menyelesaikannya dengan tiga aturan sederhana:
    - setiap data punya `uuid`, sehingga aman dikirim ulang;
    - data tidak pernah diubah (append-only);
    - stok dihitung dari jumlah semua pergerakan.

    Dengan tiga aturan itu, urutan kedatangan tidak berpengaruh dan tidak perlu algoritma penggabungan yang rumit.

---

## M0 — Fondasi

### Apa yang dibuat
- Proyek Laravel 13 dari starter kit React resmi (Inertia + React 19 + Tailwind 4), ditambah Sanctum (token untuk PWA) dan Pest (test).
- **Enum** untuk semua nilai tetap (`app/Enums`): peran pengguna, status posko, status klaim, tipe stok, kategori pengungsi, basis/konsumsi/prioritas item.
- **Skema database** lengkap PRD §10 + model Eloquent + factory untuk test.
- **Seeder**: katalog 12 barang (setiap angka punya `source_note`) dan akun demo.
- **Spike PWA**: halaman `/posko-app` yang tetap terbuka saat offline + penyimpanan lokal Dexie (IndexedDB).
- Fondasi UI: token warna status, `status.ts`, `format.ts`, tipe domain, komponen `StatusBadge`.

### Kenapa dibuat begini
- **Enum, bukan string bebas.** `PledgeStatus::canTransitionTo()` menyimpan aturan "status boleh pindah ke mana" di satu tempat. Alternatif ditolak: cek `if ($status === 'dikirim')` tersebar di banyak controller → mudah salah ketik dan sulit diuji.
- **Laporan & stok append-only** (tidak pernah di-update/delete). Dua HP offline yang menambah data tidak saling menimpa. Stok dihitung dari jumlah semua pergerakan.
- **"Laporan terkini" = `recorded_at` terbesar**, bukan data yang terakhir sampai di server (`Posko::latestReport`). Laporan lama yang baru tersinkron tidak menimpa laporan yang lebih baru.
- **PWA terpisah dari Inertia.** Halaman Inertia selalu meminta server setiap pindah halaman, jadi tidak bisa offline. PWA petugas adalah React SPA sendiri yang di-cache oleh service worker.
- **Service worker disajikan dari `/sw.js`**, bukan `/build/sw.js`. Service worker hanya boleh mengontrol folder tempat ia berada; header `Service-Worker-Allowed: /` + alamat root membuatnya bisa mengontrol `/posko-app`.
- **Badge status = warna + ikon + label**, latar lembut + teks gelap, agar orang buta warna tetap bisa membaca dan kontras ≥ 4.5:1.

### File penting
| File | Fungsi |
|---|---|
| `app/Enums/PledgeStatus.php` | Status klaim + aturan transisi (`canTransitionTo`) |
| `app/Models/Posko.php` | Posko + relasi + scope `verified()` + `latestReport` |
| `database/migrations/2026_12_02_*` | Tabel domain (poskos, items, laporan, stok, klaim, cache kebutuhan) |
| `database/seeders/ItemSeeder.php` | Katalog barang + sumber angka (`source_note`) |
| `resources/js/posko-app/db.ts` | Skema IndexedDB (outbox + data referensi) |
| `app/Http/Controllers/ServiceWorkerController.php` | Menyajikan `/sw.js` dan `/manifest.webmanifest` dari root |
| `vite.config.ts` (bagian `VitePWA`) | Konfigurasi service worker (precache aset `/build/`) |
| `resources/js/lib/status.ts` | Satu-satunya sumber warna/label/ikon status |

### Alur data spike offline
1. Petugas membuka `/posko-app` saat online → browser mengunduh HTML + JS + CSS.
2. `main.tsx` mendaftarkan `/sw.js`. Service worker menyimpan (precache) semua aset build dan halaman `/posko-app` ke Cache Storage.
3. Sinyal mati → petugas membuka `/posko-app` lagi → service worker menjawab dari cache, tanpa server.
4. Data form disimpan ke IndexedDB dengan status `pending` → badge "N data menunggu sinyal" (dikirim ke server di M1).

### Pertanyaan juri yang mungkin + jawaban
1. **Kenapa ada tabel `posko_needs` padahal kebutuhan bisa dihitung langsung?** — Itu cache. Peta di-refresh tiap 10 detik oleh banyak pengunjung; menghitung ulang setiap request berat. Hasil hitung disimpan, dan dihitung ulang hanya saat data posko berubah (target < 300 ms untuk 200 posko).
2. **Bagaimana membuktikan aplikasi benar-benar bisa offline?** — Build produksi (`npm run build` + `php artisan serve`), buka `/posko-app`, lalu Chrome DevTools → Network → Offline → reload. Halaman tetap tampil dan data tersimpan di IndexedDB. Tim juga sudah menguji ini secara otomatis dengan browser headless.
3. **Kenapa susu formula tidak ada di katalog?** — Pedoman pemberian makan bayi dalam situasi darurat menganjurkan perlindungan ASI dan tidak membagikan susu formula secara umum tanpa penilaian tenaga kesehatan. Kebutuhan bayi diwakili popok; balita diwakili MPASI.
4. **Dari mana angka kebutuhan per orang?** — Air bersih dari standar minimum Sphere (15 L/orang/hari). Angka lain masih ASUMSI dan ditandai begitu di `source_note`; tim sedang memvalidasi ke relawan/BPBD.

## M1 — Alur utama end-to-end

### Apa yang dibuat
- **`NeedCalculator`** (`app/Services/NeedCalculator.php`): satu-satunya tempat menghitung kebutuhan 3 hari, kekurangan, dan status posko (merah/kuning/hijau/tidak melapor). Kelas murni: tanpa database, tanpa `now()`, sehingga mudah diuji (21 test unit).
- **Cache `posko_needs`** + job `RecalculatePoskoNeeds` + perintah `php artisan posko:recalculate` (jadwal tiap 15 menit agar posko yang diam berubah menjadi "tidak melapor").
- **API untuk PWA**: login token (`POST /api/v1/auth/token`), `GET /bootstrap`, `POST /sync` (idempoten berdasarkan `uuid`).
- **PWA petugas offline**: login sekali, lapor pengungsi, catat stok, antrean "menunggu sinyal", kirim otomatis saat sinyal kembali, daftar data yang perlu diperbaiki.
- **Peta publik `/`**: Leaflet + OpenStreetMap, marker berwarna + legenda, daftar posko terurut, ringkasan 3 angka, polling 10 detik.
- **Detail posko `/poskos/{id}`**: komposisi pengungsi dan tabel kebutuhan (butuh 3 hari, tersedia, sedang dikirim, kurang).

### Alur data utama (HP offline → peta)
1. Petugas mengisi laporan di HP tanpa sinyal → disimpan di IndexedDB (Dexie) dengan status `pending` dan `uuid` buatan HP.
2. Sinyal kembali → `sync.ts` mengirim semua data `pending` ke `POST /api/v1/sync`.
3. `SyncService` menyimpan semuanya dalam **satu transaksi**. `uuid` yang sudah pernah diterima dilewati, sehingga kiriman ulang aman. Record yang salah masuk `rejected`, sisanya tetap diterima.
4. Setelah transaksi selesai, job `RecalculatePoskoNeeds` memanggil `NeedCalculator` → `posko_needs` dan kolom `poskos.status` diperbarui.
5. Peta di laptop memanggil `GET /api/v1/map/poskos` tiap 10 detik. API hanya **membaca cache** (tanpa menghitung ulang), jadi cepat (± 160 ms untuk 200 posko).

### Kenapa dibuat begini
- **Kalkulator murni.** Waktu "sekarang" dikirim sebagai parameter, jadi test bisa memakai waktu tetap ("laporan 25 jam lalu → tidak melapor") tanpa trik.
- **Validasi dua lapis di sync.** Bentuk batch salah → 422. Isi satu record salah → hanya record itu ditolak, agar satu angka keliru tidak menahan seluruh antrean di HP.
- **Polling, bukan WebSocket.** Lebih sederhana, jalan di hosting biasa, dan 10 detik cukup untuk koordinasi bantuan. Polling berhenti saat tab tidak terlihat untuk menghemat kuota.
- **Peta tidak "melompat".** Auto-fit hanya saat data pertama tiba; polling berikutnya hanya mengganti warna marker.
- **Tampilan HP dulu.** Di layar 360 px daftar posko menjadi *bottom sheet* yang bisa ditarik, dan tabel kebutuhan berubah menjadi kartu.

### Hasil uji end-to-end (T1.12)
| Tanggal | Lingkungan | Skenario | Hasil |
|---|---|---|---|
| 2 Des 2026 | Lokal (`php artisan serve`, build produksi), dua jendela Edge headless: "HP" 360 px + "laptop" 1366 px | PWA `petugas7` offline → lapor +38 bayi → "1 data menunggu sinyal" → peta tetap 3 posko kritis → online → terkirim | Marker posko berubah hijau → **merah** ("Popok sekali pakai cukup 0,7 hari"), ringkasan 3 → 4 posko kritis, **7,2 detik** setelah sinkron. LULUS |
| _belum_ | **Server live + HP Android sungguhan** (mode pesawat) | Sama seperti di atas | Menunggu deploy (T0.6) |

### File penting
| File | Fungsi |
|---|---|
| `app/Services/NeedCalculator.php` | Rumus kebutuhan & status (murni) |
| `app/Services/PoskoNeedsRepository.php` | Mengambil data, memanggil kalkulator, menyimpan cache |
| `app/Services/SyncService.php` | Menerima data offline: transaksi, idempoten, penolakan per record |
| `app/Services/MapQuery.php` | Query peta: posko terverifikasi + 3 kekurangan teratas |
| `resources/js/posko-app/sync.ts` | Antrean kirim di HP + backoff saat gagal |
| `resources/js/hooks/use-polling.ts` | Polling 10 detik + AbortController + jeda saat tab tersembunyi |
| `resources/js/pages/map/index.tsx` | Halaman peta (panel desktop / bottom sheet HP) |
| `resources/js/pages/poskos/show.tsx` | Detail posko |

### Pertanyaan juri yang mungkin + jawaban
1. **Apa yang terjadi jika HP mengirim data yang sama dua kali (sinyal putus saat menunggu jawaban)?** — Setiap data punya `uuid` buatan HP. Server menyimpan `uuid` itu dengan indeks unik; kiriman kedua dikenali sebagai "sudah diterima" dan tidak dicatat dua kali. Ada test untuk ini (`SyncTest`).
2. **Bagaimana posko yang petugasnya tidak melapor bisa ketahuan?** — Perintah `posko:recalculate` dijadwalkan tiap 15 menit. Jika laporan terakhir lebih dari 24 jam, statusnya menjadi "Tidak melapor" (abu-abu) dan naik ke urutan atas daftar, karena kondisinya tidak diketahui.
3. **Kenapa status posko merah padahal stok beras banyak?** — Status ditentukan oleh barang **prioritas tinggi** yang paling cepat habis. Jika popok atau air bersih cukup kurang dari 1 hari, posko merah walau beras melimpah, dan alasannya tertulis ("Popok sekali pakai cukup 0,7 hari").

## M2 — Klaim bantuan & dashboard

### Apa yang dibuat
- **Halaman kebutuhan `/kebutuhan`**: daftar kekurangan semua posko, bisa disaring dan diurutkan. Relawan bisa langsung klaim dari sini.
- **Alur klaim relawan**: *diklaim → dikirim → diterima*, atau *dibatalkan*/*kedaluwarsa*. Relawan melihat semua klaimnya di **"Klaim saya"** (`/relawan/klaim`).
- **Konfirmasi bantuan di PWA**: petugas menekan "Diterima" (juga bisa offline). `SyncService` otomatis menulis pergerakan stok "masuk".
- **Kedaluwarsa 48 jam**: perintah `pledges:expire` dijadwalkan tiap jam. Klaim yang tidak dikirim dibatalkan, dan kekurangan muncul lagi.
- **Dasbor koordinator**: ringkasan wilayah, posko kritis, posko yang tidak melapor lebih dari 24 jam, peta kecil. Ada juga halaman **verifikasi posko** baru.
- **Daftarkan posko** (`/poskos/create`): relawan memilih titik di peta atau GPS. Posko baru menunggu verifikasi koordinator, dan pendaftarnya menjadi petugas posko itu.
- **Halaman Tentang** (`/tentang`): cara kerja aplikasi dan asal setiap angka kebutuhan (sumber atau ASUMSI).

### Kenapa dibuat begini
- **Klaim memakai `lockForUpdate`.** Saat dua relawan mengklaim popok yang sama bersamaan, baris kebutuhan dikunci. Relawan kedua baru dicek setelah klaim pertama tersimpan, jadi total klaim tidak bisa melebihi kekurangan. Alternatif yang ditolak: cek di frontend saja, yang bisa diakali dan kalah balapan.
- **Setiap perubahan status klaim dicatat di `pledge_events`.** Riwayat bisa ditelusuri, misalnya siapa yang membatalkan dan kapan. Transisi status dijaga `PledgeStatus::canTransitionTo()`.
- **Stok bertambah saat petugas mengonfirmasi, bukan saat relawan menandai "dikirim".** Pihak penerima yang tahu barang benar-benar sampai.
- **Frontend tidak memeriksa peran.** Server mengirim `auth.can` (`coordinate`, `claim`, `usePoskoApp`, `registerPosko`) dari Gate/Policy. Tampilan hanya menyembunyikan tombol, dan aturan sebenarnya tetap di server.
- **Posko baru wajib diverifikasi** sebelum tampil di peta publik, agar peta tidak diisi posko palsu.

### File penting
| File | Fungsi |
|---|---|
| `app/Services/PledgeService.php` | Klaim, tandai dikirim, batal, kedaluwarsa (dengan penguncian baris) |
| `app/Services/StockLedger.php` | Menghitung stok dan bantuan "sedang dikirim" dari data append-only |
| `app/Policies/PledgePolicy.php` | Siapa boleh klaim, membatalkan, atau mengonfirmasi |
| `app/Services/NeedsQuery.php` | Query halaman `/kebutuhan` (saring + urut) |
| `app/Services/CoordinatorDashboard.php` | Angka ringkasan dan daftar posko untuk dasbor |
| `app/Actions/Coordinator/VerifyPosko.php` | Verifikasi posko oleh koordinator |
| `app/Actions/Poskos/RegisterPosko.php` | Mendaftarkan posko + menjadikan pendaftar petugas |
| `app/Console/Commands/ExpirePledgesCommand.php` | `pledges:expire` (48 jam) |
| `resources/js/pages/needs/index.tsx` | Halaman kebutuhan + dialog klaim |
| `resources/js/pages/pledges/index.tsx` | "Klaim saya" |
| `resources/js/posko-app/screens/incoming-aid.tsx` | Daftar bantuan masuk + tombol "Diterima" di PWA |
| `resources/js/pages/coordinator/dashboard.tsx` | Dasbor koordinator |

### Pertanyaan juri yang mungkin + jawaban
1. **Apa yang terjadi jika relawan klaim lalu tidak pernah mengirim?** — Setelah 48 jam klaim berstatus "diklaim" otomatis kedaluwarsa, dan kekurangan di peta muncul lagi. Relawan juga bisa membatalkan sendiri dari "Klaim saya".
2. **Bagaimana jika petugas mengonfirmasi bantuan saat offline?** — Konfirmasi masuk antrean IndexedDB seperti laporan lain dan dikirim lewat `/sync` saat sinyal kembali. Server memeriksa bahwa klaim itu memang untuk posko si petugas dan statusnya boleh menjadi "diterima". Kiriman ulang tidak menambah stok dua kali karena idempoten per `uuid`.
3. **Bisakah orang sembarangan mendaftarkan posko palsu?** — Bisa mendaftar, tetapi posko tidak tampil di peta publik sebelum diverifikasi koordinator. Koordinator melihat nama, lokasi, dan kontak pendaftar di halaman verifikasi.

## M3 — Finalisasi

### Apa yang dibuat
- **Bahasa Indonesia di semua halaman**, termasuk halaman login, keamanan akun, dan pesan validasi (`lang/id`).
- **Logo dan identitas visual**: penanda lokasi dengan tenda. Dipakai di favicon, ikon PWA, dan tampilan auth.
- **Mode demo** (`DEMO_MODE=true`): tombol masuk cepat per peran di halaman login dan di PWA, diberi label "data fiktif".
- **`php artisan demo:reset`**: mengembalikan data demo sebelum presentasi tanpa menghapus akun demo dan login HP petugas.
- **Email dimatikan sementara**: verifikasi email dan lupa kata sandi tidak dipakai karena belum ada layanan email.
- **Perbaikan hapus akun**: akun yang punya riwayat (laporan, stok, klaim, posko) atau akun koordinator tidak bisa dihapus. Sebelumnya, menghapus akun ikut menghapus laporan dan stok.
- **PWA meminta penyimpanan *persistent*** agar data "menunggu sinyal" tidak dihapus browser saat memori HP penuh.
- **Aset visual tim** (`resources/images`): logo, ikon barang & kategori pengungsi, penanda peta per status, ilustrasi, dan latar. Ikon PWA ikut disimpan untuk offline; ilustrasi besar hanya di halaman web.
- **README lengkap** dengan diagram arsitektur, cara instalasi, akun demo, dan screenshot di `docs/screenshots/`.

### Kenapa dibuat begini
- **Foreign key `restrictOnDelete` untuk pelapor/pencatat.** Laporan dan stok adalah catatan append-only. Menghapus pengguna tidak boleh ikut menghapus sejarah posko, jadi database menolaknya, dan Gate `delete-account` menjelaskan alasannya di tampilan.
- **`demo:reset` memakai TRUNCATE, bukan `migrate:fresh`.** ID kembali dari 1 sehingga tautan demo (`/poskos/1`) tetap sama, sementara token HP petugas tidak hilang. Perintah ini menolak berjalan di production tanpa `--force`.
- **Email dimatikan lewat konfigurasi Fortify, bukan dihapus dari kode inti.** Fitur bisa dinyalakan lagi dengan satu baris setelah ada layanan email.

### File penting
| File | Fungsi |
|---|---|
| `app/Console/Commands/ResetDemoCommand.php` | `demo:reset` |
| `app/Support/DemoAccounts.php` | Daftar akun demo (dipakai seeder dan halaman login) |
| `app/Models/User.php` (`hasActivityHistory`) | Mengecek apakah akun punya riwayat sebelum dihapus |
| `config/fortify.php` | Fitur email yang dimatikan (beserta cara menyalakan lagi) |
| `lang/id/`, `lang/id.json` | Terjemahan pesan Laravel |
| `README.md`, `docs/screenshots/` | Dokumentasi untuk juri |

### Hasil uji (bug bash, PRD §17.4, diemulasikan di browser headless)
| Skenario | Hasil |
|---|---|
| PWA offline: lapor pengungsi + catat stok + konfirmasi bantuan → 3 data "menunggu sinyal" → online | Terkirim, peta berubah **1,0 detik** setelah sinkron. LULUS |
| Peta tampil di 360 px | < 10 detik, tanpa geser horizontal, tanpa teks Inggris di 16 halaman. LULUS |
| PWA bisa dipasang (installability Chrome) | Tanpa error. LULUS |
| Clone bersih dari GitHub + `composer run setup` | 225 test lulus, semua halaman 200, bug bash LULUS |
| HP Android sungguhan + server live | **Belum**: menunggu hosting (T0.6) |

### Pertanyaan juri yang mungkin + jawaban
0. **Apakah gambar-gambar ini membuat aplikasi berat di HP?** — Tidak untuk aplikasi petugas: PWA hanya memakai ikon SVG kecil (±0,5 KB per ikon) yang disimpan service worker agar tampil saat offline. Ilustrasi WebP (50–190 KB) hanya ada di halaman web seperti Tentang dan halaman masuk, sudah diperkecil, dan tidak ikut diunduh oleh aplikasi offline.
1. **Kenapa akun tidak bisa dihapus?** — Akun itu punya riwayat laporan, stok, atau klaim. Riwayat posko adalah catatan bencana yang tidak boleh hilang, jadi database menolak penghapusan (foreign key *restrict*). Akun tanpa riwayat tetap bisa dihapus.
2. **Bagaimana kalau juri mengacak-acak data saat mencoba?** — Kami menjalankan `php artisan demo:reset`. Data posko kembali seperti awal, akun yang dibuat juri dihapus, dan akun demo tetap bisa dipakai.
3. **Kenapa tidak ada "lupa kata sandi"?** — Fitur itu butuh layanan pengiriman email, dan versi lomba belum memakainya. Kodenya masih ada dan dinyalakan lewat `config/fortify.php`, alasannya tercatat di `docs/DECISIONS.md`.

## Tambahan — Halaman depan & fitur pendukung

### Apa yang dibuat
- Halaman depan (`/`) dengan judul besar, cuplikan peta langsung, angka nyata, cara kerja, peran, mode offline, kebutuhan mendesak, dan FAQ. Peta pindah ke `/peta` dan bisa disaring per status & kabupaten.
- Tombol "Bagikan ke WhatsApp" di detail posko, dan tombol "Unduh rekap (CSV)" di dasbor koordinator.
- Font judul Instrument Serif dan palet warna dari paket aset tim.

### Kenapa dibuat begini
- Pengunjung pertama (dan juri) perlu paham masalahnya dulu, baru melihat peta. Angka di halaman depan diambil dari query yang sama dengan peta & dasbor, jadi tidak ada angka karangan.
- Relawan di lapangan berkoordinasi lewat grup WhatsApp, dan rapat posko memakai Excel; dua fitur ini menyambungkan aplikasi ke kebiasaan itu.

### File penting
- `app/Http/Controllers/LandingController.php`, `resources/js/pages/landing/index.tsx`, `resources/js/components/landing/`
- `app/Services/PoskoRecapExport.php`, `app/Http/Controllers/Coordinator/RecapExportController.php`
- `resources/js/components/posko/share-posko.tsx`

### Pertanyaan juri yang mungkin + jawaban
1. **Desainnya meniru template?** — Gayanya (judul serif besar, header mengambang) terinspirasi referensi desain, yang diperbolehkan guidebook. Semua isi, ilustrasi, logo, dan kode halaman dibuat tim.
2. **Kenapa CSV memakai titik koma, bukan koma?** — Excel berbahasa Indonesia memakai koma sebagai tanda desimal, jadi titik koma membuat kolom langsung terpisah rapi. BOM membuat huruf non-ASCII terbaca benar.
3. **Apa itu CSV injection dan bagaimana dicegah?** — Sel yang diawali `=` dianggap rumus oleh Excel; nama posko diisi pengguna, jadi bisa disisipi rumus berbahaya. Kami menambahkan tanda `'` di depan sel seperti itu sehingga Excel menampilkannya sebagai teks. Ada test-nya di `RecapExportTest`.
