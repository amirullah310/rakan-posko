# LEARNING — Catatan Belajar Tim

Tujuan file ini: memastikan **ketiga anggota tim paham setiap bagian kode** sebelum tanya jawab juri (20% nilai final). Diperbarui di akhir setiap milestone oleh agen AI atau anggota tim, dalam Bahasa Indonesia sederhana.

Format per milestone:
- **Apa yang dibuat**
- **Kenapa dibuat begini** (alternatif yang ditolak)
- **File penting** (path + satu kalimat fungsinya)
- **Pertanyaan juri yang mungkin + jawaban**

---

## Bank Pertanyaan Juri (isi jawabannya seiring proyek berjalan)

1. Apa bedanya Rakan Posko dengan aplikasi bencana yang sudah ada?
2. Bagaimana kalau dua HP mengirim data posko yang sama saat offline?
3. Kenapa tidak memakai Firebase/realtime database saja?
4. Dari mana angka kebutuhan per orang per hari?
5. Bagaimana mencegah relawan membuat klaim palsu atau mengklaim melebihi kebutuhan?
6. Bagaimana jika jam di HP petugas salah?
7. Bagaimana jika HP petugas hilang atau kehabisan baterai sebelum data terkirim?
8. Kenapa status posko memperhitungkan bantuan yang masih di perjalanan?
9. Bagaimana keamanan token di HP?
10. Kenapa memakai polling, bukan WebSocket?
11. Bagaimana aplikasi ini bisa dipakai BPBD sungguhan? Apa yang kurang?
12. Kenapa tidak membagikan susu formula di katalog?
13. Bagaimana menjamin data pengungsi tidak bocor?
14. Berapa lama data tersimpan offline di HP?
15. Bagian mana yang paling sulit dibuat dan bagaimana kalian menyelesaikannya?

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
(diisi setelah M2 selesai)

## M3 — Finalisasi
(diisi setelah M3 selesai)
