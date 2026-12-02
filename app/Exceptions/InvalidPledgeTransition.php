<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Enums\PledgeStatus;
use Illuminate\Validation\ValidationException;

/**
 * Transisi status klaim yang tidak diizinkan state machine (PRD F4.3 AC1).
 * Turunan ValidationException → otomatis HTTP 422 (API) atau kembali ke
 * form dengan pesan error (web). SyncService menangkapnya sebagai
 * `invalid_transition`.
 */
final class InvalidPledgeTransition extends ValidationException
{
    public const MESSAGE = 'Perubahan status tidak valid';

    public static function between(PledgeStatus $from, PledgeStatus $to): self
    {
        /** @var self $exception */
        $exception = self::withMessages([
            'status' => self::MESSAGE." ({$from->label()} → {$to->label()}).",
        ]);

        return $exception;
    }
}
