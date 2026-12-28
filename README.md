# Rakan Posko

**Offline-first disaster aid coordination**: platform koordinasi kebutuhan posko pengungsian yang tetap berfungsi tanpa sinyal.

> Karya Tim **KomitPNL** (Politeknik Negeri Lhokseumawe) untuk IT Competition 2026, cabang Web Development, subtema Pelayanan Publik.

🎬 **Video demo:** [youtu.be/rgpfuuc283U](https://youtu.be/rgpfuuc283U) · 💻 Aplikasi tidak di-hosting; jalankan secara lokal lewat [Instalasi Lokal](#instalasi-lokal).

> ⚠️ **Semua data di aplikasi ini adalah data contoh fiktif.** Nama posko dan gampong ("Gampong Contoh 1", dst.), titik lokasi, jumlah pengungsi, stok, klaim, dan akun dibuat untuk demonstrasi. Nama kabupaten/kecamatan memakai wilayah sebenarnya di sekitar Lhokseumawe dan Aceh Utara agar mudah dibayangkan, tetapi titiknya hanya perkiraan kasar.

---

## Latar Belakang

Banjir dan longsor akhir November 2025 membuat banyak warga Aceh mengungsi. Bantuan datang dari banyak pihak, tetapi tidak merata: menumpuk di posko yang mudah dijangkau, sementara posko lain kekurangan. Pendataan hanya per KK sehingga kebutuhan bayi dan ibu hamil tidak terhitung, dan jaringan internet sempat mati berhari-hari sehingga laporan dari posko tidak terkirim.

Rakan Posko (bahasa Aceh: *kawan posko*) menjawab tiga masalah itu:

| Masalah | Jawaban Rakan Posko |
|---|---|
| Bantuan ada, tetapi tidak sampai ke posko yang membutuhkan | Peta publik kekurangan tiap posko; klaim relawan langsung mengurangi kekurangan sehingga tidak ada pengiriman berlebih |
| Kebutuhan kelompok rentan tidak terhitung | Petugas melapor jumlah pengungsi **per kategori** (bayi, balita, ibu hamil, lansia, …); kebutuhan dihitung dari situ |
| Aplikasi mati saat sinyal mati | Aplikasi petugas bekerja **offline**; data terkirim otomatis saat sinyal kembali, tanpa data ganda |

## Fitur

| Fitur | Penjelasan |
|---|---|
| 📴 Laporan posko offline | PWA petugas: lapor pengungsi, catat stok, konfirmasi bantuan diterima, semuanya bisa tanpa sinyal |
| 🧮 Hitung kebutuhan otomatis | Kebutuhan 3 hari per barang dari jumlah pengungsi per kategori; status posko merah/kuning/hijau |
| 🏠 Halaman depan | Cerita singkat masalah & solusi, angka nyata dari database, cuplikan peta langsung, kebutuhan paling mendesak |
| 🗺️ Peta kebutuhan (`/peta`) | Semua posko terverifikasi, diperbarui tiap 10 detik, saring per status & kabupaten, nyaman di layar 360 px |
| 📣 Bagikan posko | Teks ajakan berisi status & barang yang kurang, dibagikan ke WhatsApp atau disalin |
| 🤝 Klaim & lacak bantuan | Relawan klaim barang → tandai dikirim → posko konfirmasi diterima → stok bertambah otomatis |
| 📊 Dasbor koordinator | Ringkasan wilayah, posko kritis & tidak melapor > 24 jam, verifikasi posko baru, unduh rekap CSV untuk rapat |
| 📍 Daftarkan posko | Relawan mendaftarkan posko baru (pilih titik di peta / GPS) lalu menjadi petugasnya |

## Tampilan

<img src="docs/screenshots/00-beranda-desktop.png" alt="Halaman depan Rakan Posko">

| Peta publik | Aplikasi posko (offline) | Dasbor koordinator |
|---|---|---|
| <img src="docs/screenshots/02-peta-hp.png" width="220" alt="Peta posko di HP"> | <img src="docs/screenshots/08a-pwa-lapor-offline-hp.png" width="220" alt="Lapor pengungsi saat offline"> | <img src="docs/screenshots/09-dasbor-koordinator-desktop.png" width="380" alt="Dasbor koordinator"> |

Screenshot lengkap (HP & desktop) ada di [`docs/screenshots/`](docs/screenshots/).

## Tech Stack

Laravel 13 · PHP 8.3+ · Inertia 3 · React 19 · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui · Laravel Fortify & Sanctum · vite-plugin-pwa (Workbox) · Dexie.js (IndexedDB) · zod · Leaflet + OpenStreetMap · SQLite (lokal) / MySQL 8 (produksi) · Pest · PHPStan (Larastan level 7) · Pint

## Arsitektur

```mermaid
flowchart LR
    subgraph HP["HP petugas posko (bisa offline)"]
        PWA["PWA React<br/>(resources/js/posko-app)"]
        IDB[("IndexedDB<br/>outbox + cache")]
        SW["Service worker<br/>(cache aplikasi)"]
        PWA <--> IDB
        SW -.-> PWA
    end

    subgraph Web["Browser relawan & koordinator"]
        Inertia["Halaman Inertia + React<br/>peta Leaflet"]
    end

    subgraph Server["Laravel"]
        Sync["SyncService<br/>(idempoten per UUID)"]
        Pledge["PledgeService<br/>(lockForUpdate)"]
        Repo["PoskoNeedsRepository"]
        Calc["NeedCalculator<br/>(fungsi murni)"]
        DB[("Database<br/>laporan & stok append-only")]
        Sync --> Repo
        Pledge --> Repo
        Repo --> Calc
        Repo --> DB
    end

    IDB -- "POST /api/v1/sync<br/>(token Sanctum)" --> Sync
    Inertia -- "klaim, verifikasi" --> Pledge
    Inertia -- "GET /api/v1/map/poskos<br/>tiap 10 detik" --> DB
```

- **PWA petugas** menyimpan setiap laporan/stok/konfirmasi di IndexedDB dengan UUID, lalu mengirimnya ke `POST /api/v1/sync` saat online. Server mengabaikan UUID yang sudah pernah diterima, jadi kiriman ulang tidak membuat data ganda.
- **`NeedCalculator`** adalah satu-satunya tempat perhitungan kebutuhan: kelas murni tanpa query DB dan tanpa `now()`, sehingga mudah diuji.
- **Laporan dan stok append-only** (tidak pernah diubah/dihapus). Stok = jumlah semua pergerakan, sehingga urutan data yang datang dari banyak HP offline tidak berpengaruh.
- **Klaim bantuan** memakai transaksi + `lockForUpdate`, jadi dua relawan yang mengklaim bersamaan tidak bisa melebihi kekurangan.

Penjelasan lengkap: [`docs/PRD.md`](docs/PRD.md) · keputusan teknis: [`docs/DECISIONS.md`](docs/DECISIONS.md) · catatan belajar tim: [`docs/LEARNING.md`](docs/LEARNING.md).

## Instalasi Lokal

Prasyarat: **PHP 8.3+** (ekstensi bawaan Laravel, termasuk `pdo_sqlite`), **Composer 2**, **Node.js 22+**.

```bash
git clone https://github.com/amirullah310/rakan-posko.git
cd rakan-posko
composer run setup     # install PHP & JS, .env, APP_KEY, database SQLite + data demo, build aset
php artisan serve
```

Buka http://localhost:8000 (halaman depan). Peta posko ada di http://localhost:8000/peta.

<details>
<summary>Langkah manual (setara dengan <code>composer run setup</code>)</summary>

```bash
composer install
npm install
cp .env.example .env            # Windows PowerShell: copy .env.example .env
php artisan key:generate
php artisan migrate --seed      # membuat database/database.sqlite bila belum ada
npm run build
php artisan serve
```

Untuk MySQL: ubah `DB_CONNECTION=mysql` dan `DB_*` di `.env` sebelum `migrate`.
</details>

Mode pengembangan (hot reload): `composer run dev`.

### Menguji mode offline

Service worker hanya aktif di **build produksi** (`npm run build` + `php artisan serve`), bukan di `composer run dev`.

1. Buka http://localhost:8000/posko-app di Chrome, masuk sebagai petugas (tombol **"Isi akun petugas demo"**).
2. DevTools → **Network → Offline**, lalu muat ulang halaman: aplikasi tetap terbuka.
3. Lapor pengungsi / catat stok / konfirmasi bantuan → muncul "menunggu sinyal".
4. Kembalikan ke **Online** → data terkirim otomatis; peta di tab lain berubah dalam ≤ 10 detik.

## Akun Demo

Kata sandi semua akun demo = nilai `DEMO_PASSWORD` di `.env` (bawaan: `password`). Bila `DEMO_MODE=true`, halaman masuk menampilkan tombol masuk cepat untuk setiap peran.

| Peran | Email | Untuk mencoba |
|---|---|---|
| Koordinator | koordinator@rakanposko.test | Dasbor wilayah, verifikasi posko, riwayat posko |
| Petugas posko | posko@rakanposko.test | `/posko-app`: lapor offline, stok, konfirmasi bantuan |
| Relawan | relawan@rakanposko.test | `/kebutuhan`: klaim bantuan, "Klaim saya" |
| Relawan 2 | relawan2@rakanposko.test | Relawan kedua dengan klaim demo |

Mengembalikan data demo sebelum presentasi (akun demo & login HP petugas tetap berlaku):

```bash
php artisan demo:reset          # di production: php artisan demo:reset --force
```

> Versi lomba belum memakai layanan email, sehingga **verifikasi email dan lupa kata sandi dimatikan** (lihat `config/fortify.php` dan `docs/DECISIONS.md`). Akun baru langsung bisa dipakai.

## Perintah Penting

| Perintah | Kegunaan |
|---|---|
| `php artisan demo:reset` | Kembalikan data demo (posko, laporan, stok, klaim) |
| `php artisan posko:recalculate` | Hitung ulang kebutuhan & status semua posko (terjadwal tiap 15 menit) |
| `php artisan pledges:expire` | Batalkan klaim "diklaim" > 48 jam (terjadwal tiap jam) |
| `php artisan schedule:work` | Menjalankan jadwal di lokal (di server: cron `schedule:run` tiap menit) |

## Pengujian

```bash
php artisan test                                        # Pest: unit + feature
vendor/bin/pint --test                                  # gaya kode PHP
vendor/bin/phpstan analyse --memory-limit=1G            # analisis statis (level 7)
npm run build && npm run types:check && npm run check   # build, TypeScript, lint & format
```

**231 test** (1.145 assertion). 14 di antaranya test bawaan starter kit untuk verifikasi email & reset kata sandi yang otomatis dilewati karena fiturnya dimatikan. Cakupan utama:

- `NeedCalculatorTest`: perhitungan kebutuhan, pembulatan, urutan aturan status (merah/kuning/hijau/tidak melapor)
- `SyncTest`: sinkronisasi idempoten, duplikat, data tidak valid, jam HP yang melenceng, konfirmasi bantuan
- `PledgeServiceTest` / `PledgeFlowTest`: klaim tidak melebihi kekurangan, alur status, kedaluwarsa 48 jam
- `RecapExportTest`: rekap CSV (BOM, pemisah `;`, sel berawalan `=` dinetralkan)
- `PoskoRegistrationTest`, `CoordinatorTest`, `MapApiTest`, `LandingPageTest`, `AccountTest`, `DemoResetTest`, …

## Struktur Folder Penting

```
app/Services/NeedCalculator.php        # logika hitung kebutuhan & status posko (murni)
app/Services/PoskoNeedsRepository.php  # ambil data → NeedCalculator → simpan hasil
app/Services/SyncService.php           # sinkronisasi idempoten dari PWA
app/Services/PledgeService.php         # klaim bantuan dengan penguncian baris
app/Policies/                          # aturan hak akses (PoskoPolicy, PledgePolicy)
app/Enums/                             # status, peran, kategori (PHP enum)
resources/js/posko-app/                # PWA petugas posko (offline, tanpa Inertia)
resources/js/pages/                    # halaman Inertia (peta, kebutuhan, koordinator, …)
resources/js/lib/status.ts             # satu-satunya sumber warna/label/ikon status
resources/images/                      # aset visual tim: logo, ikon, penanda peta, ilustrasi (WebP)
database/seeders/                      # katalog barang + data demo fiktif
docs/                                  # PRD, keputusan teknis, catatan belajar
```

## Tim KomitPNL

| Nama | Posisi |
|---|---|
| Amirullah | Ketua |
| Muhammad Aziz | Anggota |
| Muhammad Alfisyahrin Muzhaffar | Anggota |

Politeknik Negeri Lhokseumawe · 2026

## Lisensi

MIT · Peta © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright)
