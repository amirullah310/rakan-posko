<?php

declare(strict_types=1);

it('serves the PWA shell without requiring login', function () {
    $this->withoutVite();

    $this->get('/posko-app')
        ->assertOk()
        ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
        ->assertSee('id="posko-app"', false);
});

it('serves the service worker from the root with a root scope header', function () {
    $public = sys_get_temp_dir().'/rakan-posko-public-'.uniqid();
    mkdir($public.'/build', 0777, true);
    file_put_contents($public.'/build/sw.js', 'self.skipWaiting();');
    file_put_contents($public.'/build/manifest.webmanifest', '{"name":"Rakan Posko"}');
    app()->usePublicPath($public);

    $this->get('/sw.js')
        ->assertOk()
        ->assertHeader('Service-Worker-Allowed', '/')
        ->assertHeader('Content-Type', 'application/javascript; charset=utf-8');

    $this->get('/manifest.webmanifest')
        ->assertOk()
        ->assertHeader('Content-Type', 'application/manifest+json');
});

it('returns 404 for the service worker before assets are built', function () {
    app()->usePublicPath(sys_get_temp_dir().'/rakan-posko-empty-'.uniqid());

    $this->get('/sw.js')->assertNotFound();
});

it('exposes the fictional petugas demo account only in demo mode', function () {
    config(['app.demo_mode' => true]);
    $this->get(route('posko-app'))
        ->assertSee('<meta name="rakan-demo-email" content="posko@rakanposko.test">', false);

    config(['app.demo_mode' => false]);
    $this->get(route('posko-app'))->assertDontSee('rakan-demo-email');
});
