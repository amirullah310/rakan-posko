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
(diisi setelah M1 selesai)

## M2 — Klaim bantuan & dashboard
(diisi setelah M2 selesai)

## M3 — Finalisasi
(diisi setelah M3 selesai)
