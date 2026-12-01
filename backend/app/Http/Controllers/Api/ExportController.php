<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BackupService;
use App\Services\CalendarService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ExportController extends Controller
{
    public function __construct(
        private readonly BackupService $backups,
        private readonly CalendarService $calendar,
    ) {
    }

    public function json(Request $request): Response
    {
        $data = $this->backups->data($request->user());

        return response()->json($data, 200, [
            'Content-Disposition' => 'attachment; filename="LiD-Agenda-'.now()->format('Y-m-d').'.json"',
        ]);
    }

    public function ics(Request $request): Response
    {
        return response($this->calendar->exportIcs($request->user()), 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="LiD-Agenda-'.now()->format('Y-m-d').'.ics"',
        ]);
    }

    public function csv(Request $request): Response
    {
        return response($this->calendar->exportCsv($request->user()), 200, [
            'Content-Type' => 'text/csv; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="LiD-Agenda-'.now()->format('Y-m-d').'.csv"',
        ]);
    }
}
