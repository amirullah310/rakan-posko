<?php

declare(strict_types=1);

namespace App\Services\Sync;

use App\Enums\SyncRejectionCode;

/**
 * Hasil pemrosesan satu batch sinkronisasi. Dikumpulkan selama proses,
 * lalu dikirim kembali ke PWA agar tiap record bisa ditandai synced/failed.
 */
final class SyncResult
{
    /** @var list<string> */
    public array $accepted = [];

    /** @var list<string> */
    public array $duplicates = [];

    /** @var list<array{uuid: string, code: string, message: string}> */
    public array $rejected = [];

    /** @var array<int, true> posko_id yang datanya berubah */
    public array $affectedPoskoIds = [];

    public function accept(string $uuid, int $poskoId): void
    {
        $this->accepted[] = $uuid;
        $this->affectedPoskoIds[$poskoId] = true;
    }

    public function duplicate(string $uuid): void
    {
        $this->duplicates[] = $uuid;
    }

    public function reject(string $uuid, SyncRejectionCode $code, string $message): void
    {
        $this->rejected[] = ['uuid' => $uuid, 'code' => $code->value, 'message' => $message];
    }

    public function received(): int
    {
        return count($this->accepted) + count($this->duplicates) + count($this->rejected);
    }
}
