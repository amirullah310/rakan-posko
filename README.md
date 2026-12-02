# Rakan Posko

**Offline-first disaster aid coordination** — platform koordinasi kebutuhan posko pengungsian yang tetap berfungsi tanpa sinyal.

> Karya Tim **KomitPNL** (Politeknik Negeri Lhokseumawe) untuk IT Competition 2026 — cabang Web Development, subtema Pelayanan Publik.

🔗 **Live demo:** [diisi] · 🎬 **Video demo:** [diisi] · 📄 **Proposal:** [diisi]

---

## Latar Belakang

Banjir dan longsor akhir November 2025 membuat ratusan ribu warga Aceh mengungsi. Bantuan datang dari banyak pihak, tetapi tidak merata: menumpuk di posko yang mudah dijangkau, sementara posko lain kekurangan. Pendataan hanya per KK sehingga kebutuhan bayi dan ibu hamil tidak terhitung, dan jaringan internet mati hampir dua pekan sehingga laporan dari posko tidak terkirim.

Rakan Posko (bahasa Aceh: *kawan posko*) menjawab tiga masalah itu.

## Fitur

| Fitur | Penjelasan |
|---|---|
| 📴 Laporan posko offline | Petugas melapor komposisi pengungsi & stok dari HP; data terkirim otomatis saat sinyal kembali |
| 🧮 Hitung kebutuhan otomatis | Kekurangan per barang untuk 3 hari dihitung dari jumlah pengungsi per kategori |
| 🗺️ Peta kebutuhan | Semua posko berwarna merah/kuning/hijau, diperbarui tiap 10 detik |
| 🤝 Klaim & lacak bantuan | Relawan mengklaim barang spesifik; bantuan dilacak sampai diterima; tidak ada pengiriman berlebih |
| 📊 Dashboard koordinator | Posko kritis, posko yang tidak melapor > 24 jam, verifikasi posko baru |

## Tech Stack

Laravel 13 · PHP 8.4 · Inertia · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Laravel Sanctum · vite-plugin-pwa (Workbox) · Dexie.js (IndexedDB) · Leaflet + OpenStreetMap · MySQL 8 · Pest

## Arsitektur

[sisipkan gambar arsitektur: `docs/architecture.png`]

- **PWA petugas posko** (React SPA + service worker + IndexedDB) → `POST /api/v1/sync` (idempoten per UUID)
- **Web relawan & koordinator** (Inertia + React + Leaflet)
- **`NeedCalculator`**: satu-satunya tempat perhitungan kebutuhan, diuji dengan unit test
- Laporan & stok **append-only** → bebas konflik saat banyak perangkat offline

Penjelasan lengkap: [`docs/PRD.md`](docs/PRD.md).

## Instalasi Lokal

Prasyarat: PHP 8.4, Composer, Node.js 22, (opsional) MySQL 8.

```bash
git clone [URL_REPO] rakan-posko
cd rakan-posko
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite      # atau atur DB_* untuk MySQL di .env
php artisan migrate --seed
npm run build
php artisan serve
```

Buka http://localhost:8000. Untuk mode pengembangan: `composer run dev`.

> Uji fitur offline memakai build produksi (`npm run build` + `php artisan serve`), lalu Chrome DevTools → Network → Offline di halaman `/posko-app`.

## Akun Demo

| Peran | Email | Password |
|---|---|---|
| Koordinator | koordinator@rakanposko.test | [lihat `DEMO_PASSWORD`] |
| Petugas posko | posko@rakanposko.test | [lihat `DEMO_PASSWORD`] |
| Relawan | relawan@rakanposko.test | [lihat `DEMO_PASSWORD`] |

## Pengujian

```bash
php artisan test
vendor/bin/pint --test
```

[diisi: jumlah test & cakupan utama]

## Struktur Folder Penting

```
app/Services/NeedCalculator.php     # logika hitung kebutuhan & status posko
app/Services/SyncService.php        # sinkronisasi idempoten dari PWA
app/Services/PledgeService.php      # klaim bantuan dengan penguncian
resources/js/posko-app/             # PWA petugas posko (offline)
resources/js/pages/                 # halaman Inertia
docs/                               # PRD, keputusan teknis, catatan belajar
```

## Tim KomitPNL

| Nama | Peran |
|---|---|
| [Nama] | Backend & Lead |
| [Nama] | Offline & PWA |
| [Nama] | UI, Peta & Konten |

Politeknik Negeri Lhokseumawe · 2026

## Lisensi

MIT
