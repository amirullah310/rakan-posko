<?php

declare(strict_types=1);

namespace App\Http\Controllers\Coordinator;

use App\Http\Controllers\Controller;
use App\Services\PoskoRecapExport;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** GET /koordinator/rekap.csv — unduh rekap semua posko terverifikasi. */
final class RecapExportController extends Controller
{
    public function __invoke(PoskoRecapExport $export): StreamedResponse
    {
        $filename = 'rekap-posko-'.Carbon::now('Asia/Jakarta')->format('Ymd-Hi').'.csv';

        return response()->streamDownload(function () use ($export): void {
            $out = fopen('php://output', 'wb');

            if ($out === false) {
                return;
            }

            // BOM agar Excel membaca huruf non-ASCII dengan benar
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, PoskoRecapExport::HEADER, PoskoRecapExport::DELIMITER, escape: '');

            foreach ($export->rows() as $row) {
                fputcsv($out, $row, PoskoRecapExport::DELIMITER, escape: '');
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
