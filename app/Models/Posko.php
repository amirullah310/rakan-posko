<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PoskoStatus;
use Carbon\CarbonImmutable;
use Database\Factories\PoskoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property int $id
 * @property string $name
 * @property string $kabupaten
 * @property string $kecamatan
 * @property string $gampong
 * @property string|null $address_note
 * @property float $lat
 * @property float $lng
 * @property int|null $petugas_id
 * @property CarbonImmutable|null $verified_at
 * @property CarbonImmutable|null $rejected_at
 * @property CarbonImmutable|null $last_report_at
 * @property PoskoStatus $status
 * @property string|null $status_reason
 * @property int $needs_score
 * @property int $total_refugees
 * @property CarbonImmutable|null $needs_updated_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read User|null $petugas
 * @property-read PoskoReport|null $latestReport
 */
#[Fillable([
    'name', 'kabupaten', 'kecamatan', 'gampong', 'address_note', 'lat', 'lng',
    'petugas_id', 'verified_at', 'rejected_at', 'last_report_at',
    'status', 'status_reason', 'needs_score', 'total_refugees', 'needs_updated_at',
])]
final class Posko extends Model
{
    /** @use HasFactory<PoskoFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'lat' => 'float',
            'lng' => 'float',
            'verified_at' => 'datetime',
            'rejected_at' => 'datetime',
            'last_report_at' => 'datetime',
            'needs_updated_at' => 'datetime',
            'status' => PoskoStatus::class,
            'needs_score' => 'integer',
            'total_refugees' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function petugas(): BelongsTo
    {
        return $this->belongsTo(User::class, 'petugas_id');
    }

    /**
     * @return HasMany<PoskoReport, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(PoskoReport::class);
    }

    /**
     * Laporan "terkini" = recorded_at terbesar, bukan yang terakhir tiba di server (PRD §12.4).
     *
     * @return HasOne<PoskoReport, $this>
     */
    public function latestReport(): HasOne
    {
        return $this->hasOne(PoskoReport::class)->ofMany(['recorded_at' => 'max', 'id' => 'max']);
    }

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    /**
     * @return HasMany<Pledge, $this>
     */
    public function pledges(): HasMany
    {
        return $this->hasMany(Pledge::class);
    }

    /**
     * @return HasMany<PoskoNeed, $this>
     */
    public function needs(): HasMany
    {
        return $this->hasMany(PoskoNeed::class);
    }

    public function isVerified(): bool
    {
        return $this->verified_at !== null && $this->rejected_at === null;
    }

    /**
     * Posko yang tampil di publik: terverifikasi dan tidak ditolak.
     *
     * @param  Builder<Posko>  $query
     */
    public function scopeVerified(Builder $query): void
    {
        $query->whereNotNull('verified_at')->whereNull('rejected_at');
    }

    /**
     * @param  Builder<Posko>  $query
     */
    public function scopePendingVerification(Builder $query): void
    {
        $query->whereNull('verified_at')->whereNull('rejected_at');
    }
}
