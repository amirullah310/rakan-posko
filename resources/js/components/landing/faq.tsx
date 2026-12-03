import { Plus } from 'lucide-react';

const QUESTIONS = [
    {
        q: 'Apakah data di sini kondisi posko sungguhan?',
        a: 'Belum. Nama posko dan gampong, titik di peta, jumlah pengungsi, stok, dan klaim adalah data contoh fiktif untuk demonstrasi. Nama kabupaten dan kecamatan memakai wilayah sebenarnya di sekitar Lhokseumawe dan Aceh Utara.',
    },
    {
        q: 'Bagaimana kebutuhan posko dihitung?',
        a: 'Jumlah pengungsi per kelompok (dewasa, anak, balita, bayi, ibu hamil, lansia) dikalikan standar per orang, untuk 3 hari ke depan. Hasilnya dikurangi stok dan bantuan yang sedang dikirim. Air bersih memakai standar Sphere; angka lain masih perkiraan dan ditandai di halaman Tentang.',
    },
    {
        q: 'Apa yang terjadi bila dua relawan mengklaim barang yang sama?',
        a: 'Server memeriksa ulang sisa kekurangan saat klaim disimpan, dengan penguncian baris di database. Klaim kedua hanya bisa sebanyak sisa kekurangan, sehingga posko tidak dibanjiri kiriman yang sama.',
    },
    {
        q: 'Bagaimana bila relawan tidak jadi mengirim?',
        a: 'Klaim yang tidak dikirim dalam 48 jam otomatis dibatalkan, dan kekurangan posko muncul lagi di peta untuk relawan lain.',
    },
    {
        q: 'Apakah data pribadi pengungsi disimpan?',
        a: 'Tidak. Rakan Posko hanya menyimpan jumlah pengungsi per kelompok. Nomor HP petugas posko hanya terlihat oleh koordinator.',
    },
];

/** Pertanyaan umum: <details> bawaan HTML, bisa dibuka dengan keyboard tanpa JavaScript. */
export function Faq() {
    return (
        <div className="flex flex-col divide-y rounded-2xl border bg-card">
            {QUESTIONS.map((item) => (
                <details key={item.q} className="group px-5 py-1 sm:px-6">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium [&::-webkit-details-marker]:hidden">
                        {item.q}
                        <Plus
                            aria-hidden
                            className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                        />
                    </summary>
                    <p className="pb-5 text-muted-foreground">{item.a}</p>
                </details>
            ))}
        </div>
    );
}
