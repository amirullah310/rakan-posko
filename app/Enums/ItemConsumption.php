<?php

declare(strict_types=1);

namespace App\Enums;

enum ItemConsumption: string
{
    /** Dipakai setiap hari: kebutuhan = orang × rate × horizon hari. */
    case Harian = 'harian';

    /** Dibagikan sekali: kebutuhan = orang × rate. */
    case Sekali = 'sekali';
}
