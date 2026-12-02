<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Pledge;
use App\Models\User;

/**
 * Siapa boleh melakukan apa pada klaim bantuan (PRD F4.3, §14).
 * Policy hanya menjawab "boleh/tidak"; apakah status-nya valid diurus
 * state machine di PledgeService.
 */
final class PledgePolicy
{
    /** Relawan & koordinator boleh mengklaim kebutuhan. */
    public function create(User $user): bool
    {
        return $user->hasRole(UserRole::Relawan, UserRole::Koordinator);
    }

    public function view(User $user, Pledge $pledge): bool
    {
        return $this->isOwner($user, $pledge)
            || $user->isKoordinator()
            || $pledge->posko->petugas_id === $user->id;
    }

    /** Hanya relawan pemilik klaim yang menandai barang sudah dikirim. */
    public function markShipped(User $user, Pledge $pledge): bool
    {
        return $this->isOwner($user, $pledge);
    }

    /** Petugas posko tujuan (atau koordinator) mengonfirmasi barang diterima. */
    public function confirmReceived(User $user, Pledge $pledge): bool
    {
        return $user->can('submitData', $pledge->posko);
    }

    /** Relawan pemilik atau koordinator boleh membatalkan. */
    public function cancel(User $user, Pledge $pledge): bool
    {
        return $this->isOwner($user, $pledge) || $user->isKoordinator();
    }

    private function isOwner(User $user, Pledge $pledge): bool
    {
        return $pledge->volunteer_id === $user->id;
    }
}
