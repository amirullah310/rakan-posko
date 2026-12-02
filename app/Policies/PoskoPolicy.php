<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Posko;
use App\Models\User;

/**
 * Siapa boleh melakukan apa pada posko (PRD §19).
 */
final class PoskoPolicy
{
    /**
     * Detail posko: publik untuk posko terverifikasi; koordinator & petugasnya
     * sendiri boleh melihat posko yang belum terverifikasi.
     */
    /**
     * "Daftarkan Posko": relawan yang belum mengelola posko (satu petugas = satu posko).
     * Koordinator tidak mendaftar posko agar perannya tidak berubah.
     */
    public function create(User $user): bool
    {
        return $user->role === UserRole::Relawan && ! $user->posko()->exists();
    }

    public function view(?User $user, Posko $posko): bool
    {
        if ($posko->isVerified()) {
            return true;
        }

        return $user !== null && ($user->role === UserRole::Koordinator || $posko->petugas_id === $user->id);
    }

    /**
     * Mengirim laporan, stok, atau konfirmasi bantuan untuk posko ini.
     * Petugas hanya untuk posko miliknya; koordinator untuk semua posko.
     */
    public function submitData(User $user, Posko $posko): bool
    {
        return $user->role === UserRole::Koordinator
            || ($user->role === UserRole::Petugas && $posko->petugas_id === $user->id);
    }

    /**
     * Verifikasi / tolak posko baru.
     */
    public function verify(User $user, Posko $posko): bool
    {
        return $user->role === UserRole::Koordinator;
    }
}
