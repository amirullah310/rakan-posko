<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

it('renders the public map page at /peta for guests', function () {
    $this->get('/peta')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('map/index'));
});

it('keeps the home route name used by the starter kit on the landing page', function () {
    expect(route('home', absolute: false))->toBe('/')
        ->and(route('map', absolute: false))->toBe('/peta');
});
