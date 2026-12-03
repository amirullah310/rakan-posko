<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Models\Posko;
use App\Models\User;
use App\Services\PoskoRecapExport;
use Database\Seeders\DatabaseSeeder;

/** @return list<list<string>> */
function recapRows(string $csv): array
{
    $lines = preg_split("/\r?\n/", trim(substr($csv, 3))); // tanpa BOM

    return array_map(fn (string $line) => str_getcsv($line, ';', '"', ''), $lines);
}

it('downloads a semicolon CSV of verified poskos for the koordinator', function () {
    $this->seed(DatabaseSeeder::class);
    $koordinator = User::where('email', 'koordinator@rakanposko.test')->firstOrFail();
    Posko::factory()->unverified()->create(['name' => 'Posko Belum Diperiksa']);

    $response = $this->actingAs($koordinator)->get(route('coordinator.recap'))->assertOk();

    expect($response->headers->get('content-type'))->toContain('text/csv')
        ->and($response->headers->get('content-disposition'))->toContain('rekap-posko-');

    $csv = $response->streamedContent();
    $rows = recapRows($csv);

    expect(str_starts_with($csv, "\xEF\xBB\xBF"))->toBeTrue()
        ->and($rows[0])->toBe(PoskoRecapExport::HEADER)
        ->and(count($rows) - 1)->toBe(Posko::query()->verified()->count())
        // paling mendesak di atas, seperti dasbor
        ->and($rows[1][4])->toBe(PoskoStatus::Merah->label())
        ->and($csv)->not->toContain('Posko Belum Diperiksa');
});

it('neutralises spreadsheet formulas in user supplied names', function () {
    $koordinator = User::factory()->koordinator()->create();
    Posko::factory()->create(['name' => '=HYPERLINK("http://contoh.test")']);

    $rows = recapRows($this->actingAs($koordinator)->get(route('coordinator.recap'))->streamedContent());

    expect($rows[1][0])->toBe('\'=HYPERLINK("http://contoh.test")');
});
