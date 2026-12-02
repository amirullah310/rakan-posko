<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Status klaim bantuan (PRD §5 F4.3).
 *
 * diklaim ──▶ dikirim ──▶ diterima
 *    │           │
 *    └──▶ batal ◀┘
 */
enum PledgeStatus: string
{
    case Diklaim = 'diklaim';
    case Dikirim = 'dikirim';
    case Diterima = 'diterima';
    case Batal = 'batal';

    public function label(): string
    {
        return match ($this) {
            self::Diklaim => 'Diklaim',
            self::Dikirim => 'Dikirim',
            self::Diterima => 'Diterima',
            self::Batal => 'Batal',
        };
    }

    public function canTransitionTo(self $next): bool
    {
        return in_array($next, $this->allowedTransitions(), true);
    }

    /**
     * @return list<self>
     */
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::Diklaim => [self::Dikirim, self::Diterima, self::Batal],
            self::Dikirim => [self::Diterima, self::Batal],
            self::Diterima, self::Batal => [],
        };
    }

    /**
     * Ability PledgePolicy yang dibutuhkan untuk MEMINDAHKAN klaim ke status ini.
     * Dipakai Form Request (otorisasi) dan PledgeResource (tombol yang tampil).
     */
    public function requiredAbility(): ?string
    {
        return match ($this) {
            self::Dikirim => 'markShipped',
            self::Diterima => 'confirmReceived',
            self::Batal => 'cancel',
            self::Diklaim => null,
        };
    }

    /**
     * Klaim yang masih "dalam perjalanan" dan dihitung sebagai inTransit.
     */
    public function isActive(): bool
    {
        return $this === self::Diklaim || $this === self::Dikirim;
    }

    /**
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [self::Diklaim->value, self::Dikirim->value];
    }
}
