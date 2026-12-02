<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;

it('allows the valid transitions', function (PledgeStatus $from, PledgeStatus $to) {
    expect($from->canTransitionTo($to))->toBeTrue();
})->with([
    'diklaim → dikirim' => [PledgeStatus::Diklaim, PledgeStatus::Dikirim],
    'diklaim → batal' => [PledgeStatus::Diklaim, PledgeStatus::Batal],
    'diklaim → diterima (petugas konfirmasi langsung)' => [PledgeStatus::Diklaim, PledgeStatus::Diterima],
    'dikirim → diterima' => [PledgeStatus::Dikirim, PledgeStatus::Diterima],
    'dikirim → batal' => [PledgeStatus::Dikirim, PledgeStatus::Batal],
]);

it('rejects invalid transitions', function (PledgeStatus $from, PledgeStatus $to) {
    expect($from->canTransitionTo($to))->toBeFalse();
})->with([
    'dikirim → diklaim' => [PledgeStatus::Dikirim, PledgeStatus::Diklaim],
    'diterima → batal' => [PledgeStatus::Diterima, PledgeStatus::Batal],
    'diterima → dikirim' => [PledgeStatus::Diterima, PledgeStatus::Dikirim],
    'batal → diklaim' => [PledgeStatus::Batal, PledgeStatus::Diklaim],
    'batal → dikirim' => [PledgeStatus::Batal, PledgeStatus::Dikirim],
    'diklaim → diklaim' => [PledgeStatus::Diklaim, PledgeStatus::Diklaim],
]);

it('treats only diklaim and dikirim as active', function () {
    expect(PledgeStatus::Diklaim->isActive())->toBeTrue()
        ->and(PledgeStatus::Dikirim->isActive())->toBeTrue()
        ->and(PledgeStatus::Diterima->isActive())->toBeFalse()
        ->and(PledgeStatus::Batal->isActive())->toBeFalse();
});
