<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BilanController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $from = $data['from'];
        $to = $data['to'];

        $tasks = $request->user()->tasks()
            ->with('histories')
            ->where('unplanned', false)
            ->whereDate('date', '<=', $to)
            ->where(function ($query) use ($from): void {
                $query->whereNull('end_date')->whereDate('date', '>=', $from)
                    ->orWhereDate('end_date', '>=', $from);
            })
            ->orderBy('date')
            ->orderBy('time')
            ->get();

        $done = $tasks->where('result', 'done')->count();
        $partial = $tasks->where('result', 'partial')->count();
        $other = $tasks->count() - $done - $partial;

        $past = [];

        foreach ($tasks as $task) {
            $currentDate = $task->date?->format('Y-m-d');
            $seen = [];

            foreach ($task->histories as $history) {
                $before = $history->before;

                if (empty($before['date'])) {
                    continue;
                }

                if ($before['date'] < $from || $before['date'] > $to || $before['date'] === $currentDate) {
                    continue;
                }

                if (isset($seen[$before['date']])) {
                    continue;
                }

                $seen[$before['date']] = true;
                $past[] = [
                    'task_id' => $task->id,
                    'title' => $task->title,
                    'before' => $before,
                    'at' => $history->created_at?->toIso8601String(),
                ];
            }
        }

        $unplanned = $request->user()->tasks()
            ->where('unplanned', true)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->orderBy('date')
            ->get();

        return response()->json([
            'from' => $from,
            'to' => $to,
            'stats' => [
                'done' => $done,
                'partial' => $partial,
                'other' => $other,
                'total' => $tasks->count(),
            ],
            'tasks' => TaskResource::collection($tasks),
            'past' => $past,
            'unplanned' => TaskResource::collection($unplanned),
        ]);
    }
}
