<?php

/*
|--------------------------------------------------------------------------
| Data posko demo (PRD §16.2)
|--------------------------------------------------------------------------
|
| TODO tim: ganti nama posko/gampong dengan nama asli dan koordinat dengan
| titik posko/meunasah asli. Koordinat di bawah hanya PERKIRAAN kasar di
| sekitar pusat kecamatan; JANGAN diklaim akurat.
|
| "scenario" menentukan stok yang di-seed sehingga status hasil hitung:
|   merah_utama  → posko demo utama, merah karena POPOK & MPASI kurang (PRD §21)
|   merah        → merah karena air bersih
|   kuning       → air bersih cukup ±2 hari
|   hijau        → semua kebutuhan utama ≥ 3 hari
|   tidak_melapor→ laporan terakhir > 24 jam
|   belum_verifikasi → menunggu verifikasi koordinator (tidak tampil publik)
|
| "counts": dewasa, anak, balita, bayi, ibu_hamil, lansia, disabilitas
*/

return [
    [
        'name' => 'Posko Meunasah Gampong A',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Banda Sakti', 'gampong' => 'Gampong Contoh 1',
        'lat' => 5.1801, 'lng' => 97.1507,
        'petugas' => 'posko@rakanposko.test', 'scenario' => 'merah_utama',
        'counts' => [60, 25, 12, 6, 4, 8, 2],
    ],
    [
        'name' => 'Posko Meunasah Gampong Contoh 2',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Muara Dua', 'gampong' => 'Gampong Contoh 2',
        'lat' => 5.1512, 'lng' => 97.1188,
        'petugas' => 'petugas1@rakanposko.test', 'scenario' => 'merah',
        'counts' => [85, 30, 10, 4, 3, 12, 3],
    ],
    [
        'name' => 'Posko Balai Desa Gampong Contoh 3',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Langkahan', 'gampong' => 'Gampong Contoh 3',
        'lat' => 4.9363, 'lng' => 97.4227,
        'petugas' => 'petugas2@rakanposko.test', 'scenario' => 'merah',
        'counts' => [120, 45, 18, 7, 5, 15, 4],
    ],
    [
        'name' => 'Posko Masjid Gampong Contoh 4',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Tanah Jambo Aye', 'gampong' => 'Gampong Contoh 4',
        'lat' => 5.0571, 'lng' => 97.4856,
        'petugas' => 'petugas3@rakanposko.test', 'scenario' => 'tidak_melapor',
        'counts' => [70, 22, 9, 3, 2, 10, 1],
    ],
    [
        'name' => 'Posko SD Negeri Gampong Contoh 5',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Muara Satu', 'gampong' => 'Gampong Contoh 5',
        'lat' => 5.2003, 'lng' => 97.0612,
        'petugas' => 'petugas4@rakanposko.test', 'scenario' => 'kuning',
        'counts' => [55, 20, 8, 3, 2, 6, 1],
    ],
    [
        'name' => 'Posko Meunasah Gampong Contoh 6',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Lhoksukon', 'gampong' => 'Gampong Contoh 6',
        'lat' => 5.0503, 'lng' => 97.3189,
        'petugas' => 'petugas5@rakanposko.test', 'scenario' => 'kuning',
        'counts' => [95, 35, 14, 5, 4, 11, 2],
    ],
    [
        'name' => 'Posko Dayah Gampong Contoh 7',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Matangkuli', 'gampong' => 'Gampong Contoh 7',
        'lat' => 5.0287, 'lng' => 97.2468,
        'petugas' => 'petugas6@rakanposko.test', 'scenario' => 'kuning',
        'counts' => [65, 28, 11, 4, 3, 9, 2],
    ],
    [
        'name' => 'Posko Kantor Keuchik Gampong Contoh 8',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Blang Mangat', 'gampong' => 'Gampong Contoh 8',
        'lat' => 5.1478, 'lng' => 97.2094,
        'petugas' => 'petugas7@rakanposko.test', 'scenario' => 'hijau',
        'counts' => [40, 15, 6, 2, 1, 5, 1],
    ],
    [
        'name' => 'Posko Meunasah Gampong Contoh 9',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Banda Sakti', 'gampong' => 'Gampong Contoh 9',
        'lat' => 5.1756, 'lng' => 97.1402,
        'petugas' => 'petugas8@rakanposko.test', 'scenario' => 'hijau',
        'counts' => [50, 18, 7, 2, 2, 7, 1],
    ],
    [
        'name' => 'Posko Gedung Serbaguna Gampong Contoh 10',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Muara Dua', 'gampong' => 'Gampong Contoh 10',
        'lat' => 5.1395, 'lng' => 97.1302,
        'petugas' => 'petugas9@rakanposko.test', 'scenario' => 'hijau',
        'counts' => [75, 26, 9, 3, 3, 10, 2],
    ],
    [
        'name' => 'Posko Meunasah Gampong Contoh 11',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Lhoksukon', 'gampong' => 'Gampong Contoh 11',
        'lat' => 5.0632, 'lng' => 97.3305,
        'petugas' => 'petugas10@rakanposko.test', 'scenario' => 'hijau',
        'counts' => [35, 12, 5, 2, 1, 4, 0],
    ],
    [
        'name' => 'Posko Masjid Gampong Contoh 12',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Matangkuli', 'gampong' => 'Gampong Contoh 12',
        'lat' => 5.0198, 'lng' => 97.2601,
        'petugas' => 'petugas11@rakanposko.test', 'scenario' => 'hijau',
        'counts' => [45, 16, 6, 2, 2, 6, 1],
    ],
    [
        'name' => 'Posko Meunasah Gampong Contoh 13',
        'kabupaten' => 'Kabupaten Aceh Utara', 'kecamatan' => 'Langkahan', 'gampong' => 'Gampong Contoh 13',
        'lat' => 4.9502, 'lng' => 97.4108,
        'petugas' => 'petugas12@rakanposko.test', 'scenario' => 'belum_verifikasi',
        'counts' => [30, 10, 4, 1, 1, 3, 0],
    ],
    [
        'name' => 'Posko Balai Pengajian Gampong Contoh 14',
        'kabupaten' => 'Kota Lhokseumawe', 'kecamatan' => 'Blang Mangat', 'gampong' => 'Gampong Contoh 14',
        'lat' => 5.1603, 'lng' => 97.2231,
        'petugas' => 'petugas13@rakanposko.test', 'scenario' => 'belum_verifikasi',
        'counts' => [25, 9, 3, 1, 1, 2, 0],
    ],
];
