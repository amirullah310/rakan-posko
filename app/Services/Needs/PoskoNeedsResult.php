<?php

declare(strict_types=1);

namespace App\Services\Needs;

use App\Enums\PoskoStatus;

final readonly class PoskoNeedsResult
{
    /**
     * @param  list<ItemNeed>  $needs
     */
    public function __construct(
        public array $needs,
        public PoskoStatus $status,
        public string $reason,
        public int $score,
        public int $totalRefugees,
    ) {}
}
