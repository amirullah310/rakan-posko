# CLAUDE.md

@AGENTS.md

## Khusus Claude Code

- Sebelum tugas pertama di sesi baru: baca `docs/TASKS.md` dan bagian `docs/PRD.md` yang relevan. Jangan memuat seluruh PRD jika hanya butuh satu bagian.
- Gunakan plan mode (Shift+Tab) untuk tugas yang menyentuh lebih dari 3 file atau mengubah skema database.
- Slash command proyek:
  - `/next-task` — kerjakan tugas berikutnya dari `docs/TASKS.md` sampai definisi selesai.
  - `/verify` — jalankan seluruh pemeriksaan kualitas dan laporkan hasilnya.
  - `/explain-for-team` — tulis penjelasan milestone terakhir ke `docs/LEARNING.md`.
- Saat menjalankan perintah yang lama (`composer run dev`, `php artisan serve`), jalankan di background dan hentikan setelah selesai.
- Jika terminal tidak bisa menjalankan browser, sebutkan langkah uji manual yang harus dilakukan pengguna (mis. uji offline di Chrome DevTools) alih-alih mengklaim sudah diuji.
- Laporkan di akhir setiap tugas: file yang diubah, test yang dijalankan beserta hasilnya, dan langkah uji manual yang tersisa.
