<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Catatan satu request sinkronisasi dari PWA (PRD §10.9).
 *
 * @property int $id
 * @property string $device_id
 * @property int $user_id
 * @property int|null $posko_id
 * @property int $received
 * @property int $accepted
 * @property int $duplicates
 * @property int $rejected
 * @property CarbonImmutable|null $client_sent_at
 * @property CarbonImmutable|null $created_at
 */
#[Fillable(['device_id', 'user_id', 'posko_id', 'received', 'accepted', 'duplicates', 'rejected', 'client_sent_at'])]
final class SyncBatch extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'client_sent_at' => 'datetime',
            'received' => 'integer',
            'accepted' => 'integer',
            'duplicates' => 'integer',
            'rejected' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
