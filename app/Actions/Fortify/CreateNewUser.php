<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'phone' => $this->phoneRules(),
            'password' => $this->passwordRules(),
        ], [
            'phone.regex' => 'Nomor HP tidak valid. Contoh: 081234567890.',
        ])->validate();

        return User::create([
            'name' => $input['name'],
            'email' => $input['email'],
            'phone' => filled($input['phone'] ?? null) ? $input['phone'] : null,
            'password' => $input['password'],
            // registrasi publik selalu relawan (PRD §3); petugas lewat "Daftarkan Posko"
            'role' => UserRole::Relawan,
        ]);
    }
}
