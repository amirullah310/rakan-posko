<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\Posko;
use App\Services\PoskoNeedsRepository;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * php artisan posko:recalculate            → semua posko yang tidak ditolak
 * php artisan posko:recalculate --posko=3  → satu posko
 *
 * Dijadwalkan tiap 15 menit agar aturan "tidak melapor > 24 jam" tetap berlaku
 * walau tidak ada data baru yang masuk.
 */
#[Signature('posko:recalculate {--posko= : ID posko tertentu}')]
#[Description('Hitung ulang kebutuhan dan status posko')]
final class RecalculatePoskoNeedsCommand extends Command
{
    public function handle(PoskoNeedsRepository $repository): int
    {
        $query = Posko::query()->whereNull('rejected_at');

        if ($this->option('posko') !== null) {
            $query->whereKey((int) $this->option('posko'));
        }

        $count = 0;
        $query->each(function (Posko $posko) use ($repository, &$count): void {
            $repository->recalculate($posko);
            $count++;
        });

        $this->info("{$count} posko dihitung ulang.");

        return self::SUCCESS;
    }
}
