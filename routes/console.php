<?php

use Illuminate\Support\Facades\Schedule;

/*
| Jadwal (butuh cron "* * * * * php artisan schedule:run" di server).
*/

// Hitung ulang status semua posko (aturan "tidak melapor > 24 jam") — PRD F2.1 AC2
Schedule::command('posko:recalculate')->everyFifteenMinutes()->withoutOverlapping();

// Batalkan klaim "diklaim" > 48 jam tanpa perubahan — PRD F4.3 AC3
Schedule::command('pledges:expire')->hourly()->withoutOverlapping();
