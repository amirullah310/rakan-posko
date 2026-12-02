<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\StockMovementType;
use Carbon\CarbonImmutable;
use Database\Factories\StockMovementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pergerakan stok. Append-only (PRD §10.5).
 *
 * @property int $id
 * @property string $uuid
 * @property int $posko_id
 * @property int $item_id
 * @property StockMovementType $type
 * @property float $qty
 * @property int|null $pledge_id
 * @property int $recorded_by
 * @property string|null $note
 * @property CarbonImmutable $recorded_at
 * @property CarbonImmutable $synced_at
 * @property int|null $sync_batch_id
 */
#[Fillable([
    'uuid', 'posko_id', 'item_id', 'type', 'qty', 'pledge_id', 'recorded_by', 'note',
    'recorded_at', 'synced_at', 'sync_batch_id',
])]
final class StockMovement extends Model
{
    /** @use HasFactory<StockMovementFactory> */
    use HasFactory;

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'type' => StockMovementType::class,
            'qty' => 'float',
            'recorded_at' => 'datetime',
            'synced_at' => 'datetime',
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
     * @return BelongsTo<Pledge, $this>
     */
    public function pledge(): BelongsTo
    {
        return $this->belongsTo(Pledge::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
