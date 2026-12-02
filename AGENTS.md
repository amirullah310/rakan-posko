# AGENTS.md — Rakan Posko

Aturan kerja untuk agen AI (Claude Code, Antigravity, Codex, Cursor) di repo ini. Baca seluruhnya sebelum menulis kode.

## Proyek

Rakan Posko: aplikasi web offline-first untuk koordinasi kebutuhan posko pengungsian bencana (konteks: banjir Aceh 2025). Karya lomba **IT Competition 2026 — Web Development**, tim KomitPNL (Politeknik Negeri Lhokseumawe).

- **Deadline pengumpulan: 28 Desember 2026.** Setelah tanggal ini repo dibekukan (tidak boleh ada commit) sesuai aturan lomba.
- Sumber kebenaran: `docs/PRD.md`. Urutan pekerjaan: `docs/TASKS.md`.
- Juri menilai: fungsionalitas tanpa error (30%), problem solving, UI/UX, **kualitas kode & README**, dan pemahaman tim saat tanya jawab. Tulis kode yang bisa dijelaskan oleh mahasiswa, bukan kode yang paling pintar.

## Stack (jangan diganti)

- PHP 8.4, **Laravel 13** (starter kit React resmi), Fortify (auth web), Sanctum (token API untuk PWA)
- Inertia + React 19 + TypeScript strict + Tailwind 4 + shadcn/ui (versi mengikuti hasil scaffold)
- PWA petugas posko: React SPA terpisah (`resources/js/posko-app/`), **bukan Inertia**; vite-plugin-pwa + Dexie
- Peta: leaflet + react-leaflet + OpenStreetMap
- DB: SQLite (lokal/test), MySQL 8 (produksi). Migrasi harus netral.
- Test: Pest. Lint: Pint, ESLint, Prettier, `tsc`.

Menambah paket di luar `docs/PRD.md` §7 → tanya dulu ke pengguna, lalu catat di `docs/DECISIONS.md`.

## Perintah

```bash
composer run dev            # server + vite + queue (cek nama script di composer.json)
php artisan test            # semua test
php artisan test --filter=NeedCalculator
vendor/bin/pint             # format PHP
npm run lint                # ESLint (cek nama script di package.json)
npm run types               # tsc --noEmit (atau "npx tsc --noEmit" jika script tidak ada)
npm run build               # wajib lulus sebelum menandai tugas FE selesai
php artisan migrate:fresh --seed
php artisan posko:recalculate
```

Service worker hanya diuji pada build produksi (`npm run build` + `php artisan serve`), tidak di `npm run dev`.

## Alur kerja agen

1. Ambil **satu** tugas teratas yang belum dicentang di `docs/TASKS.md` (kecuali pengguna menyebut tugas lain).
2. Baca bagian PRD yang dirujuk tugas itu sebelum mengubah file.
3. Untuk tugas > 3 file: tulis rencana singkat dulu (file yang diubah + alasan), lalu kerjakan.
4. Tulis/ubah test bersama kode. Logika bisnis tanpa test = belum selesai.
5. Jalankan: test terkait → `vendor/bin/pint` → lint/types FE jika menyentuh FE → `npm run build` jika menyentuh FE/PWA.
6. Centang tugas di `docs/TASKS.md`. Jika keputusan teknis diambil, catat di `docs/DECISIONS.md`.
7. Setelah menyelesaikan satu **milestone**, tambahkan penjelasan berbahasa Indonesia sederhana di `docs/LEARNING.md`: apa yang dibuat, kenapa begitu, dan 3 pertanyaan juri yang mungkin muncul beserta jawabannya.
8. Commit kecil, Conventional Commits berbahasa Inggris: `feat(sync): accept idempotent report uploads`. Jangan commit file `.env`, `database/*.sqlite`, atau `public/build`.

Berhenti dan bertanya jika: PRD ambigu, test lama gagal karena alasan di luar tugas, atau perubahan menyentuh scope di luar PRD.

## Aturan arsitektur (wajib)

- **Controller tipis**: authorize → Form Request → panggil Service/Action → return Inertia page / API Resource.
- **Satu-satunya perhitungan kebutuhan ada di `App\Services\NeedCalculator`** — kelas murni (tanpa query DB, tanpa `now()`; waktu dioper sebagai parameter). Frontend hanya menampilkan hasil dari `posko_needs`.
- Semua tulisan dari PWA lewat `App\Services\SyncService` dalam satu transaksi DB, idempoten berdasarkan `uuid`.
- `posko_reports` dan `stock_movements` **append-only**: tidak ada update/delete. Koreksi = baris baru.
- Nilai tetap memakai **PHP backed enum** di `app/Enums`, di-cast di model. Tidak ada string ajaib untuk status/role.
- Otorisasi lewat **Policy** (`PoskoPolicy`, `PledgePolicy`) atau Gate — tidak ada `if ($user->role === ...)` di controller.
- Respons API JSON lewat **API Resource**.
- Klaim bantuan memakai transaksi + `lockForUpdate` agar total klaim tidak melebihi kekurangan.
- Waktu disimpan UTC, ditampilkan `Asia/Jakarta`.

## Konvensi kode

PHP:
- `declare(strict_types=1);` di file baru. Kelas `final` jika tidak untuk diwarisi. Type hint parameter & return di semua method.
- DTO sebagai `final readonly class`.
- Nama tabel/kolom/kelas Bahasa Inggris; nilai domain Bahasa Indonesia sesuai PRD (`dewasa`, `balita`, `diklaim`, `merah`).
- Tidak ada `dd()`, `dump()`, `ray()` yang tertinggal.

TypeScript/React:
- `strict`. Tidak ada `any` tanpa komentar alasan.
- Komponen function + hooks. Nama file kebab-case mengikuti starter kit.
- Status (warna/label/ikon) hanya dari `resources/js/lib/status.ts`.
- Tipe domain di `resources/js/types/domain.ts`, mencerminkan API Resource.
- PWA (`resources/js/posko-app/`) **tidak boleh** mengimpor Inertia, Leaflet, atau komponen berat; target ≤ 250 KB gzip.
- Teks UI Bahasa Indonesia, sederhana, tanpa istilah teknis ("menunggu sinyal", bukan "pending").
- Status jangan dibedakan dengan warna saja; selalu ada label teks.

## Jangan

- Jangan ubah versi Laravel/Inertia/React/Tailwind hasil scaffold.
- Jangan menambah fitur di luar `docs/PRD.md` §4.1–4.2 tanpa persetujuan.
- Jangan menyimpan data pribadi pengungsi (nama/NIK/alamat).
- Jangan menulis angka kebutuhan baru tanpa `source_note`; angka yang belum tervalidasi ditandai `ASUMSI`.
- Jangan mengklaim koordinat/nama gampong di seeder sebagai data asli kecuali diberikan tim.
- Jangan menghapus atau melemahkan test agar lulus.
- Jangan commit setelah 28 Desember 2026 kecuali pengguna eksplisit menyatakan perubahan itu di luar repo lomba.

## Definisi selesai (per tugas)

- [ ] Kriteria penerimaan di PRD terpenuhi
- [ ] Test baru/terkait hijau, seluruh `php artisan test` hijau
- [ ] Pint bersih; lint + types FE bersih (jika menyentuh FE)
- [ ] `npm run build` sukses (jika menyentuh FE)
- [ ] Tampilan dicek di lebar 360 px (jika UI)
- [ ] `docs/TASKS.md` dicentang; `docs/DECISIONS.md` diperbarui bila ada keputusan
