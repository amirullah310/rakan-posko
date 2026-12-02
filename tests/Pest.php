<?php

declare(strict_types=1);

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| Test Feature (gaya Pest) otomatis memakai Tests\TestCase + RefreshDatabase.
| Test Unit murni (mis. NeedCalculator) tidak butuh aplikasi Laravel.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');
