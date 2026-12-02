<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\PoskoReportFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Laporan komposisi pengungsi. Append-only (PRD §10.4).
 *
 * @property int $id
 * @property string $uuid
 * @property int $posko_id
 * @property int $reported_by
 * @property int $dewasa
 * @property int $anak
 * @property int $balita
 * @property int $bayi
 * @property int $ibu_hamil
 * @property int $lansia
 * @property int $disabilitas
 * @property string|null $note
 * @property CarbonImmutable $recorded_at
 * @property CarbonImmutable $synced_at
 * @property int|null $sync_batch_id
 */
#[Fillable([
    'uuid', 'posko_id', 'reported_by', 'dewasa', 'anak', 'balita', 'bayi', 'ibu_hamil', 'lansia',
    'disabilitas', 'note', 'recorded_at', 'synced_at', 'sync_batch_id',
])]
final class PoskoReport extends Model
{
    /** @use HasFactory<PoskoReportFactory> */
    use HasFactory;

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'dewasa' => 'integer',
            'anak' => 'integer',
            'balita' => 'integer',
            'bayi' => 'integer',
            'ibu_hamil' => 'integer',
            'lansia' => 'integer',
            'disabilitas' => 'integer',
            'recorded_at' => 'datetime',
            'synced_at' => 'datetime',
        ];
    }

    public function total(): int
    {
        return $this->dewasa + $this->anak + $this->balita + $this->bayi + $this->ibu_hamil + $this->lansia;
    }

    /**
     * @return BelongsTo<Posko, $this>
     */
    public function posko(): BelongsTo
    {
        return $this->belongsTo(Posko::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }
}
