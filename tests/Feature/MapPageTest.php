<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

it('renders the public map page at / for guests', function () {
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('map/index'));
});

it('keeps the home route name used by the starter kit', function () {
    expect(route('home', absolute: false))->toBe('/');
});
