---
description: Kerjakan tugas berikutnya dari docs/TASKS.md sampai definisi selesai
argument-hint: "[kode tugas opsional, mis. T1.5]"
---

1. Baca `docs/TASKS.md`. Jika argumen diberikan ($ARGUMENTS), kerjakan tugas itu; jika tidak, ambil tugas pertama yang belum dicentang.
2. Sebutkan tugas yang akan dikerjakan dan bagian PRD yang dirujuk. Baca bagian `docs/PRD.md` tersebut.
3. Jika tugas menyentuh lebih dari 3 file atau skema database, tulis rencana singkat (daftar file + alasan) sebelum mengubah apa pun.
4. Kerjakan sesuai aturan `AGENTS.md`. Tulis test bersama kode.
5. Jalankan pemeriksaan yang relevan: test terkait, `php artisan test`, `vendor/bin/pint`, lint & types FE dan `npm run build` jika menyentuh frontend.
6. Jika semua lulus, centang tugas di `docs/TASKS.md`; catat keputusan teknis di `docs/DECISIONS.md` bila ada.
7. Buat commit dengan pesan Conventional Commits.
8. Laporkan: file yang diubah, hasil test, langkah uji manual yang masih perlu dilakukan pengguna, dan tugas berikutnya.

Jika tugas ini menutup sebuah milestone (M0/M1/M2/M3), lanjutkan dengan instruksi `/explain-for-team`.
