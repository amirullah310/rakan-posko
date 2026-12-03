<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#087a69">
        <meta name="description" content="Aplikasi petugas posko Rakan Posko — tetap bisa dipakai tanpa sinyal.">
        <title>Rakan Posko — Petugas</title>
        @if (config('app.demo_mode'))
            {{-- versi lomba: akun petugas demo (data fiktif) agar juri bisa langsung mencoba --}}
            <meta name="rakan-demo-email" content="posko@rakanposko.test">
            <meta name="rakan-demo-password" content="{{ config('app.demo_password') }}">
        @endif

        <link rel="manifest" href="/manifest.webmanifest">
        <link rel="icon" href="/pwa/icon-192.png" type="image/png">
        <link rel="apple-touch-icon" href="/pwa/icon-192.png">

        @vite('resources/js/posko-app/main.tsx')
    </head>
    <body class="font-sans antialiased">
        <div id="posko-app"></div>
        <noscript>Aktifkan JavaScript untuk memakai Rakan Posko.</noscript>
    </body>
</html>
