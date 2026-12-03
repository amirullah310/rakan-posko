# TASKS — Rakan Posko

Kerjakan dari atas ke bawah. Satu tugas = satu commit (atau beberapa commit kecil). Centang `[x]` saat definisi selesai di `AGENTS.md` terpenuhi.
Kolom **Pemilik** mengikuti pembagian peran tim: A1 = Backend & Lead, A2 = Offline & PWA, A3 = UI, Peta & Konten.

Target tanggal mengikuti rencana kerja: fondasi s.d. 7 Des · alur utama end-to-end 14 Des · fitur inti lengkap 21 Des · **feature freeze 24 Des** · submit 27 Des · deadline 28 Des.

---

## M0 — Fondasi (target 7 Des)

- [x] **T0.1** (A1) Scaffold: `laravel new rakan-posko` (React starter kit, Pest, SQLite), `php artisan install:api`, install paket npm sesuai PRD §7.3. Pastikan `php artisan test` dan `npm run build` lulus. Catat versi aktual semua paket utama di `docs/DECISIONS.md`. *(PRD §7)*
- [x] **T0.2** (A1) Salin `AGENTS.md`, `CLAUDE.md`, `docs/`, `.claude/` dari kit ke root repo. Buat repo GitHub **publik**, push. Tambah `.env.example` lengkap (termasuk `DEMO_PASSWORD`, `APP_TIMEZONE=UTC`, `APP_DISPLAY_TIMEZONE=Asia/Jakarta`).
- [x] **T0.3** (A1) Enum di `app/Enums`: `UserRole`, `PoskoStatus`, `PledgeStatus` (dengan `canTransitionTo()`), `StockMovementType`, `RefugeeCategory`, `ItemBasis`, `ItemConsumption`, `ItemPriority`. Test unit untuk `PledgeStatus::canTransitionTo()`. *(PRD §8, §5 F4.3)*
- [x] **T0.4** (A1) Migrasi semua tabel PRD §10 + model + cast + relasi + factory. Tambah kolom `phone`, `role` ke users. *(PRD §10)*
- [x] **T0.5** (A1) `ItemSeeder` sesuai tabel PRD §11.6 (dengan `source_note`). `DemoUserSeeder` (3 akun utama + petugas lain). *(PRD §16.1)*
- [ ] **T0.6** (A1) Deploy "hello world" ke hosting pilihan dengan HTTPS. Catat pilihan & alasannya di `docs/DECISIONS.md`. *(PRD §18)*
- [x] **T0.7** (A2) **Spike PWA**: entry `resources/js/posko-app/main.tsx`, Blade shell `/posko-app`, route `/sw.js` (header `Service-Worker-Allowed: /`), konfigurasi vite-plugin-pwa PRD §12.2, form dummy yang menyimpan ke Dexie. Bukti: setelah `npm run build` + `php artisan serve`, `/posko-app` tetap terbuka saat DevTools → Offline. Jika gagal, coba `injectManifest` dan catat di DECISIONS. *(PRD §12.1–12.3)*
- [x] **T0.8** (A3) `resources/js/lib/status.ts`, `resources/js/lib/format.ts`, `resources/js/types/domain.ts`; token warna status di CSS Tailwind. Komponen `StatusBadge`. *(PRD §15.2)*
- [x] **T0.9** (Semua) Isi `docs/LEARNING.md` bagian M0.

## M1 — Alur utama end-to-end (target 14 Des)

- [x] **T1.1** (A1) DTO `RefugeeCounts`, `ItemData`, `ItemNeed`, `PoskoNeedsResult` + `NeedCalculator` murni. **Tulis test dulu** — minimal 14 skenario PRD §17.2. *(PRD §11)*
- [x] **T1.2** (A1) `PoskoNeedsRepository` (ambil data → hitung → simpan `posko_needs` + cache kolom `poskos`), job `RecalculatePoskoNeeds`, command `posko:recalculate {--posko=}`, jadwal tiap 15 menit. *(PRD §5 F2)*
- [x] **T1.3** (A1) `DemoPoskoSeeder` sesuai PRD §16.2–16.3 (koordinat perkiraan + TODO) lalu panggil recalculation di akhir `DatabaseSeeder`. Verifikasi distribusi status 3/1/3/5.
- [x] **T1.4** (A1) API: `POST/DELETE /api/v1/auth/token`, `GET /api/v1/ping`, `GET /api/v1/bootstrap` + `AuthTokenTest`. Rate limit login. *(PRD §13.1–13.3, §13.5)*
- [x] **T1.5** (A1) `SyncRequest` + `SyncService` + `POST /api/v1/sync` (reports & stock_movements dulu; pledge_confirmations di M2). `SyncTest`: accept, **idempoten 2×**, forbidden, clock skew, >100 ditolak. *(PRD §12.5, §13.4)*
- [x] **T1.6** (A2) PWA: `db.ts` (skema PRD §12.3), `api.ts` (timeout 15 s, bearer), layar login → bootstrap → simpan meta/items/stock ke Dexie. *(PRD §5 F1.2)*
- [x] **T1.7** (A2) PWA: layar Home (banner koneksi, badge pending via `useLiveQuery`, 3 tombol besar), Lapor Pengungsi (input −/+ besar, zod), Catat Stok. *(PRD §5 F1.3–F1.5, §15.3)*
- [x] **T1.8** (A2) `sync.ts`: outbox processor (trigger: online event, interval 30 s, buka app, tombol manual), lock, batch 100, backoff, tandai synced/failed, layar "Perlu diperbaiki". *(PRD §5 F1.6)*
- [x] **T1.9** (A1) `GET /api/v1/map/poskos` + `MapPoskoResource` + `MapApiTest`. *(PRD §13.6)*
- [x] **T1.10** (A3) Halaman peta `/`: Leaflet, marker berwarna + legenda, daftar posko terurut, ringkasan 3 angka, polling 10 s (`use-polling.ts`, pause saat tab tersembunyi, tanpa re-fit setelah load pertama). Responsif mobile (bottom sheet). *(PRD §5 F3.1–F3.2)*
- [x] **T1.11** (A3) Halaman detail posko `/poskos/{posko}`. *(PRD §5 F3.3)*
- [ ] **T1.12** (Semua) **Uji end-to-end di server live**: HP offline → lapor → online → marker berubah di laptop ≤ 10 s. Catat hasil di `docs/LEARNING.md`. — _Gladi lokal LULUS 2 Des (7,2 s); uji di server live + HP sungguhan menunggu T0.6._

## M2 — Klaim bantuan & dashboard (target 21 Des)

- [x] **T2.1** (A1) `PledgeService`: klaim dengan transaksi + `lockForUpdate` (qty ≤ shortage), transisi status + `pledge_events`, recalculation setelah perubahan. `PledgePolicy`. *(PRD §5 F4.2–F4.3)*
- [x] **T2.2** (A1) Rute web pledges (store, status, index) + `PledgeFlowTest`. Command expire klaim `diklaim` > 48 jam (jadwal per jam).
- [x] **T2.3** (A1) Sync `pledge_confirmations` (PRD §12.5 langkah 4) + test duplikat & transisi invalid. `bootstrap` mengirim `incoming_pledges`.
- [x] **T2.4** (A2) PWA: layar "Bantuan Masuk" + konfirmasi diterima (offline-capable). *(PRD §5 F1.7)*
- [x] **T2.5** (A3) Halaman `/kebutuhan` (filter kabupaten & item) + form klaim + halaman `/relawan/klaim` dengan stepper status. *(PRD §5 F4.1, F4.3 AC4)*
- [x] **T2.6** (A1) Middleware/Gate koordinator, `Coordinator\DashboardController`, verifikasi/tolak posko + `CoordinatorTest`. *(PRD §5 F5)*
- [x] **T2.7** (A3) Halaman dashboard koordinator + halaman verifikasi. *(PRD §15.3)*
- [x] **T2.8** (A1+A3) Alur "Daftarkan Posko" (`/poskos/create`, pilih titik di peta mini / geolokasi) + `PoskoRegistrationTest`. Redirect setelah login berdasarkan role. *(PRD §5 F0, §14)*
- [x] **T2.9** (A3) Halaman Tentang (`/tentang`): masalah, solusi, arti nama.
- [ ] **T2.10** (Semua) Uji di HP Android sungguhan + lebar 360 px semua halaman; perbaiki. *(3 Des: 16 halaman dicek di 360 px & desktop via headless Edge — tanpa overflow, tanpa teks Inggris; uji HP sungguhan menunggu T0.6.)*

## M3 — Rapikan & kumpulkan (22–28 Des)

- [x] **T3.1** (A1) Command `demo:reset`. Seed final (nama/koordinat asli dari tim jika ada). *(Tim tidak punya data asli → seed tetap fiktif & diberi label.)*
- [ ] **T3.2** (Semua) Bug bash: jalankan checklist manual PRD §17.4. Lighthouse PWA installable lulus. *(3 Des: diemulasikan di headless Edge — 3 data offline terkirim, peta berubah 1,0 s, peta < 10 s, installability tanpa error. Sisa: ulangi di HP Android sungguhan setelah T0.6.)*
- [ ] **T3.3** **24 Des — FEATURE FREEZE.** Setelah ini hanya perbaikan bug.
- [x] **T3.4** (A1) README final (lihat template `README.md`): deskripsi, fitur, tech stack, arsitektur, instalasi lokal langkah demi langkah, akun demo, cara menjalankan test, struktur folder, tim.
- [ ] **T3.5** (A3) Screenshot semua halaman untuk proposal Bab 5; rekam video demo (YouTube, unlisted/publik). *(Screenshot selesai: `docs/screenshots/` (15 gambar). Sisa: video demo oleh tim.)*
- [x] **T3.6** (A1) Verifikasi clone bersih → ikuti README → jalan. Semua test hijau. `npm run build` sukses.
- [ ] **T3.7** (A1) Tag `v1.0-submission`, push. Submit karya. **Tidak ada commit setelah 28 Des.**

## P1 — Hanya jika M0–M2 selesai sebelum 21 Des

- [ ] Ekspor CSV rekap koordinator
- [ ] Tombol "Bagikan ke WhatsApp" di detail posko
- [ ] Filter peta per kabupaten/status
- [ ] Laravel Reverb menggantikan polling (hanya jika hosting mendukung)
