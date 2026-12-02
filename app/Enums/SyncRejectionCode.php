<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Alasan sebuah record sinkronisasi ditolak server (PRD §13.4).
 */
enum SyncRejectionCode: string
{
    /** Isi data tidak valid (angka negatif, melebihi batas, dll.). */
    case Validation = 'validation';

    /** Posko bukan milik pengirim. */
    case Forbidden = 'forbidden';

    /** Status klaim tidak bisa diubah ke "diterima". */
    case InvalidTransition = 'invalid_transition';

    /** recorded_at terlalu jauh di masa depan (jam HP salah). */
    case ClockSkew = 'clock_skew';
}
