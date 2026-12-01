<?php

namespace App\Services;

use App\Models\Alert;
use App\Models\AvailabilitySlot;
use App\Models\Backup;
use App\Models\Goal;
use App\Models\Publication;
use App\Models\Task;
use App\Models\TaskSeries;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class BackupService
{
    public function capture(User $user): Backup
    {
        return DB::transaction(function () use ($user) {
            $revision = ((int) Backup::where('user_id', $user->id)->max('revision')) + 1;
            $backup = Backup::create([
                'user_id' => $user->id,
                'revision' => $revision,
                'data' => $this->data($user),
                'created_at' => now(),
            ]);

            Backup::where('user_id', $user->id)
                ->where('revision', '<=', $revision - 5)
                ->delete();

            return $backup;
        });
    }

    public function data(User $user): array
    {
        $user->loadMissing(['settings', 'tasks.reminders', 'tasks.histories', 'goals', 'availabilitySlots', 'publications', 'alerts']);

        return [
            'schemaVersion' => 1,
            'exportedAt' => now()->toIso8601String(),
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'timezone' => $user->timezone,
            ],
            'settings' => $this->attributes($user->settings),
            'series' => TaskSeries::where('user_id', $user->id)->get()->map(fn (TaskSeries $series) => $this->attributes($series))->all(),
            'goals' => $user->goals->map(fn (Goal $goal) => $this->attributes($goal))->all(),
            'tasks' => $user->tasks()->withTrashed()->with(['reminders', 'histories'])->get()->map(function (Task $task) {
                return [
                    ...$this->attributes($task),
                    'reminders' => $task->reminders->pluck('minutes_before')->all(),
                    'histories' => $task->histories->map(fn ($history) => [
                        'type' => $history->type,
                        'before' => $history->before,
                        'created_at' => $history->created_at?->toIso8601String(),
                    ])->all(),
                ];
            })->all(),
            'availability' => $user->availabilitySlots->map(fn (AvailabilitySlot $slot) => $this->attributes($slot))->all(),
            'publications' => $user->publications->map(fn (Publication $publication) => $this->attributes($publication))->all(),
            'alerts' => $user->alerts->map(fn (Alert $alert) => $this->attributes($alert))->all(),
        ];
    }

    public function restore(User $user, Backup $backup): void
    {
        $data = $backup->data;

        DB::transaction(function () use ($user, $data): void {
            Task::where('user_id', $user->id)->forceDelete();
            Goal::where('user_id', $user->id)->delete();
            TaskSeries::where('user_id', $user->id)->delete();
            AvailabilitySlot::where('user_id', $user->id)->delete();
            Publication::where('user_id', $user->id)->delete();
            Alert::where('user_id', $user->id)->delete();

            if (! empty($data['settings'])) {
                $user->settings()->updateOrCreate([], $this->only($data['settings'], [
                    'first_day', 'start_hour', 'end_hour', 'font', 'colors', 'availability',
                    'notifications', 'reminders', 'lead', 'default_delays', 'morning',
                    'morning_time', 'morning_voice', 'thought', 'thought_time',
                ]));
            }

            $seriesMap = [];

            foreach ($data['series'] ?? [] as $series) {
                $created = TaskSeries::create([
                    'user_id' => $user->id,
                    ...$this->only($series, ['frequency', 'interval', 'count', 'starts_on', 'ends_on']),
                ]);
                $seriesMap[$series['id']] = $created->id;
            }

            $goalMap = [];

            foreach ($data['goals'] ?? [] as $goal) {
                $created = Goal::create([
                    'user_id' => $user->id,
                    ...$this->only($goal, ['title', 'description', 'horizon', 'deadline', 'mode', 'progress']),
                ]);
                $goalMap[$goal['id']] = $created->id;
            }

            $publicationMap = [];

            foreach ($data['publications'] ?? [] as $publication) {
                $created = Publication::create([
                    'user_id' => $user->id,
                    ...$this->only($publication, [
                        'title', 'url', 'kind', 'coverage', 'country', 'entity', 'summary',
                        'event_date', 'deadline', 'author', 'status', 'submitted_at',
                        'published_at', 'review_note',
                    ]),
                ]);
                $publicationMap[$publication['id']] = $created->id;
            }

            foreach ($data['tasks'] ?? [] as $task) {
                $created = Task::create([
                    'user_id' => $user->id,
                    ...$this->only($task, [
                        'title', 'date', 'time', 'end_date', 'end_time', 'all_day', 'duration',
                        'margin', 'margin_mode', 'margin_value', 'travel', 'supervision',
                        'important', 'urgent', 'priority_order', 'category', 'location', 'notes',
                        'decision', 'result', 'comment', 'unplanned', 'fixed', 'deadline',
                        'delegate_to', 'version',
                    ]),
                    'goal_id' => $task['goal_id'] ? ($goalMap[$task['goal_id']] ?? null) : null,
                    'task_series_id' => $task['task_series_id'] ? ($seriesMap[$task['task_series_id']] ?? null) : null,
                ]);

                foreach ($task['reminders'] ?? [] as $delay) {
                    $created->reminders()->create(['minutes_before' => (int) $delay]);
                }

                foreach ($task['histories'] ?? [] as $history) {
                    $created->histories()->create([
                        'user_id' => $user->id,
                        'type' => $history['type'],
                        'before' => $history['before'],
                        'created_at' => $history['created_at'] ?? now(),
                    ]);
                }

                if (! empty($task['deleted_at'])) {
                    $created->delete();
                }
            }

            foreach ($data['availability'] ?? [] as $slot) {
                AvailabilitySlot::create([
                    'user_id' => $user->id,
                    ...$this->only($slot, ['day', 'start', 'end', 'label', 'type']),
                ]);
            }

            foreach ($data['alerts'] ?? [] as $alert) {
                Alert::create([
                    'user_id' => $user->id,
                    'publication_id' => $alert['publication_id'] ? ($publicationMap[$alert['publication_id']] ?? null) : null,
                    ...$this->only($alert, ['text', 'read_at']),
                ]);
            }
        });
    }

    private function attributes($model): array
    {
        return $model?->toArray() ?? [];
    }

    private function only(array $data, array $keys): array
    {
        return array_intersect_key($data, array_flip($keys));
    }
}
