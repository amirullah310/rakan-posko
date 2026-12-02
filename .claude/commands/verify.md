---
description: Jalankan semua pemeriksaan kualitas dan laporkan hasilnya
---

Jalankan berurutan dan laporkan hasil masing-masing (lulus/gagal + ringkasan error):

1. `php artisan test`
2. `vendor/bin/pint --test`
3. Lint frontend (script lint di `package.json`)
4. Type check (`npm run types` atau `npx tsc --noEmit`)
5. `npm run build`
6. Cari sisa debug: `grep -rn "dd(\|dump(\|console.log" app resources/js --include=*.php --include=*.ts --include=*.tsx`
7. Cek ukuran bundle PWA: ukuran gzip file JS entry `posko-app` di `public/build/assets` (target ≤ 250 KB).

Jangan memperbaiki apa pun tanpa diminta; cukup laporkan dan usulkan perbaikan, urut dari yang paling berisiko untuk demo.
