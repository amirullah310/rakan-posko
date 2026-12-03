<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Posko;
use App\Models\PoskoNeed;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Rekap posko terverifikasi untuk koordinator dalam bentuk CSV (dibuka di
 * Excel/Google Sheets untuk rapat posko). Hanya membaca cache kebutuhan.
 *
 * Pemisah ";" + BOM UTF-8 agar langsung terbaca rapi oleh Excel berbahasa
 * Indonesia (yang memakai koma sebagai tanda desimal).
 */
final class PoskoRecapExport
{
    public const DELIMITER = ';';

    public const HEADER = [
        'Posko',
        'Kabupaten/Kota',
        'Kecamatan',
        'Gampong',
        'Status',
        'Alasan status',
        'Pengungsi (jiwa)',
        'Laporan terakhir (WIB)',
        'Barang yang kurang',
        'Petugas',
        'Telepon petugas',
    ];

    /**
     * @return iterable<int, list<string>>
     */
    public function rows(): iterable
    {
        $poskos = Posko::query()
            ->verified()
            ->with([
                'petugas',
                'needs' => fn (HasMany $q) => $q->where('shortage_qty', '>', 0)->with('item'),
            ])
            ->get()
            ->sortBy([
                fn (Posko $a, Posko $b): int => $a->status->sortOrder() <=> $b->status->sortOrder(),
                fn (Posko $a, Posko $b): int => $b->needs_score <=> $a->needs_score,
            ]);

        foreach ($poskos as $posko) {
            yield array_map($this->safeCell(...), [
                $posko->name,
                $posko->kabupaten,
                $posko->kecamatan,
                $posko->gampong,
                $posko->status->label(),
                (string) $posko->status_reason,
                (string) $posko->total_refugees,
                $posko->last_report_at?->timezone('Asia/Jakarta')->format('d-m-Y H:i') ?? '',
                $posko->needs
                    ->map(fn (PoskoNeed $need): string => sprintf(
                        '%s %s %s',
                        $need->item->name,
                        $this->number($need->shortage_qty),
                        $need->item->unit,
                    ))
                    ->implode(', '),
                (string) $posko->petugas?->name,
                (string) $posko->petugas?->phone,
            ]);
        }
    }

    /**
     * Cegah "CSV injection": sel yang diawali = + - @ dianggap rumus oleh
     * Excel. Nama posko diisi pengguna, jadi diberi tanda kutip tunggal.
     */
    public function safeCell(string $value): string
    {
        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }

    private function number(float $value): string
    {
        return rtrim(rtrim(number_format($value, 1, ',', '.'), '0'), ',');
    }
}
