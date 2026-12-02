<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Menyajikan file PWA hasil build (public/build) dari root situs.
 *
 * Build Vite berada di /build/, sehingga service worker secara default hanya
 * boleh mengontrol /build/*. Dengan menyajikannya dari /sw.js plus header
 * Service-Worker-Allowed: /, ia bisa mengontrol /posko-app (PRD §12.2).
 * Manifest ikut disajikan dari root karena service worker mem-precache-nya
 * dengan alamat relatif terhadap /sw.js.
 */
final class ServiceWorkerController extends Controller
{
    public function serviceWorker(): BinaryFileResponse
    {
        return $this->serveBuildFile('sw.js', 'application/javascript; charset=utf-8', [
            'Service-Worker-Allowed' => '/',
        ]);
    }

    public function manifest(): BinaryFileResponse
    {
        return $this->serveBuildFile('manifest.webmanifest', 'application/manifest+json');
    }

    /**
     * @param  array<string, string>  $headers
     */
    private function serveBuildFile(string $file, string $contentType, array $headers = []): BinaryFileResponse
    {
        $path = public_path('build/'.$file);

        abort_unless(is_file($path), 404, 'File PWA belum dibuat. Jalankan npm run build.');

        return response()->file($path, [
            'Content-Type' => $contentType,
            'Cache-Control' => 'no-cache',
            ...$headers,
        ]);
    }
}
