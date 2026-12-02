<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PledgeStatus;
use Carbon\CarbonImmutable;
use Database\Factories\PledgeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Klaim bantuan relawan untuk satu item di satu posko (PRD §10.6).
 *
 * @property int $id
 * @property string $uuid
 * @property int $posko_id
 * @property int $item_id
 * @property int $volunteer_id
 * @property float $qty
 * @property float|null $received_qty
 * @property PledgeStatus $status
 * @property CarbonImmutable|null $eta
 * @property string|null $note
 * @property CarbonImmutable|null $shipped_at
 * @property CarbonImmutable|null $received_at
 * @property CarbonImmutable|null $cancelled_at
 * @property string|null $cancel_reason
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Posko $posko
 * @property-read Item $item
 * @property-read User $volunteer
 */
#[Fillable([
    'uuid', 'posko_id', 'item_id', 'volunteer_id', 'qty', 'received_qty', 'status', 'eta', 'note',
    'shipped_at', 'received_at', 'cancelled_at', 'cancel_reason',
])]
final class Pledge extends Model
{
    /** @use HasFactory<PledgeFactory> */
    use HasFactory;

    public const CANCEL_REASON_RELAWAN = 'relawan';

    public const CANCEL_REASON_KOORDINATOR = 'koordinator';

    public const CANCEL_REASON_EXPIRED = 'kedaluwarsa';

    protected function casts(): array
    {
        return [
            'qty' => 'float',
            'received_qty' => 'float',
            'status' => PledgeStatus::class,
            'eta' => 'datetime',
            'shipped_at' => 'datetime',
            'received_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Posko, $this>
     */
    public function posko(): BelongsTo
    {
        return $this->belongsTo(Posko::class);
    }

    /**
     * @return BelongsTo<Item, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function volunteer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'volunteer_id');
    }

    /**
     * @return HasMany<PledgeEvent, $this>
     */
    public function events(): HasMany
    {
        return $this->hasMany(PledgeEvent::class);
    }

    /**
     * Klaim yang masih berjalan (diklaim/dikirim).
     *
     * @param  Builder<Pledge>  $query
     */
    public function scopeActive(Builder $query): void
    {
        $query->whereIn('status', PledgeStatus::activeValues());
    }
}
