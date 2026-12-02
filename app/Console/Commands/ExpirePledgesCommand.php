<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\PledgeService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * php artisan pledges:expire
 *
 * Membatalkan klaim "diklaim" yang tidak berubah > 48 jam agar kebutuhan
 * posko tidak "tertahan" oleh janji yang tidak ditepati (PRD F4.3 AC3).
 * Dijadwalkan tiap jam.
 */
#[Signature('pledges:expire')]
#[Description('Batalkan klaim bantuan yang kedaluwarsa (> 48 jam tanpa perubahan)')]
final class ExpirePledgesCommand extends Command
{
    public function handle(PledgeService $pledges): int
    {
        $count = $pledges->expireStale();

        $this->info("{$count} klaim kedaluwarsa dibatalkan.");

        return self::SUCCESS;
    }
}
