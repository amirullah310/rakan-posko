<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PledgeStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Riwayat transisi status klaim (PRD §10.7).
 *
 * @property int $id
 * @property int $pledge_id
 * @property PledgeStatus|null $from_status
 * @property PledgeStatus $to_status
 * @property int|null $user_id
 * @property CarbonImmutable|null $created_at
 */
#[Fillable(['pledge_id', 'from_status', 'to_status', 'user_id'])]
final class PledgeEvent extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'from_status' => PledgeStatus::class,
            'to_status' => PledgeStatus::class,
        ];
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
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
