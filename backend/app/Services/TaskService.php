<?php

namespace App\Services;

use App\Enums\RecurrenceFrequency;
use App\Enums\TaskDecision;
use App\Enums\TaskResult;
use App\Models\Goal;
use App\Models\Task;
use App\Models\TaskHistory;
use App\Models\TaskSeries;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TaskService
{
    public function __construct(private readonly TimeService $time)
    {
    }

    /**
     * @return Collection<int, Task>
     */
    public function create(User $user, array $input): Collection
    {
        $frequency = (string) ($input['repeat'] ?? RecurrenceFrequency::None->value);
        $interval = (int) ($input['interval'] ?? 1);
        $count = (int) ($input['count'] ?? 1);

        if (! in_array($frequency, RecurrenceFrequency::values(), true)) {
            throw ValidationException::withMessages(['repeat' => 'Récurrence non reconnue.']);
        }

        if ($interval < 1 || $interval > 365) {
            throw ValidationException::withMessages(['interval' => 'Intervalle de répétition invalide.']);
        }

        if ($frequency === RecurrenceFrequency::None->value) {
            $count = 1;
        }

        if ($count < 1 || $count > 366) {
            throw ValidationException::withMessages(['count' => 'Choisissez entre 1 et 366 occurrences.']);
        }

        $attributes = $this->normalize($input, $user);
        $reminders = $this->normalizeReminders($input) ?? [];

        if ($frequency !== RecurrenceFrequency::None->value && ! $attributes['date']) {
            throw ValidationException::withMessages(['date' => 'La récurrence demande une date.']);
        }

        return DB::transaction(function () use ($user, $frequency, $interval, $count, $attributes, $reminders) {
            $series = null;

            if ($frequency !== RecurrenceFrequency::None->value) {
                $series = TaskSeries::create([
                    'user_id' => $user->id,
                    'frequency' => $frequency,
                    'interval' => $interval,
                    'count' => $count,
                    'starts_on' => $attributes['date'],
                ]);
            }

            $tasks = collect();
            $endOffset = $attributes['end_date'] && $attributes['date']
                ? $this->diffDays($attributes['date'], $attributes['end_date'])
                : null;

            for ($i = 0; $i < $count; $i++) {
                $row = $attributes;

                if ($i > 0) {
                    $row['date'] = $this->shiftDate($attributes['date'], $frequency, $interval * $i);

                    if ($endOffset !== null) {
                        $row['end_date'] = $this->shiftDate($row['date'], 'daily', $endOffset);
                    }
                }

                $task = Task::create([
                    'user_id' => $user->id,
                    ...$row,
                    'task_series_id' => $series?->id,
                ]);

                $this->syncReminders($task, $reminders);
                $tasks->push($task);
            }

            if ($series) {
                $series->update(['ends_on' => $tasks->last()->date?->format('Y-m-d')]);
            }

            return $tasks;
        });
    }

    public function update(User $user, Task $task, array $input, string $scope = 'one'): Task
    {
        $scope = in_array($scope, ['one', 'following', 'all'], true) ? $scope : 'one';

        if (isset($input['version']) && (int) $input['version'] !== (int) $task->version) {
            throw ValidationException::withMessages([
                'version' => 'Cette activité a été modifiée ailleurs. Rechargez-la avant de réessayer.',
            ]);
        }

        $attributes = $this->normalize($input, $user);
        $reminders = $this->normalizeReminders($input);
        $targetDate = $task->date?->format('Y-m-d');
        $newDate = $attributes['date'];

        return DB::transaction(function () use ($user, $task, $scope, $attributes, $reminders, $targetDate, $newDate) {
            $candidates = $this->candidates($task, $scope);
            $delta = $targetDate && $newDate ? $this->diffDays($targetDate, $newDate) : 0;

            foreach ($candidates as $candidate) {
                $before = $this->snapshot($candidate);
                $values = $attributes;

                if ($candidate->id !== $task->id) {
                    if ($targetDate && $newDate) {
                        $candidateDate = $candidate->date?->format('Y-m-d');
                        $values['date'] = $candidateDate
                            ? $this->shiftDate($candidateDate, 'daily', $delta)
                            : $candidateDate;

                        if ($attributes['end_date'] && $values['date']) {
                            $offset = $this->diffDays($newDate, $attributes['end_date']);
                            $values['end_date'] = $this->shiftDate($values['date'], 'daily', $offset);
                        }
                    }

                    $values['result'] = $candidate->result;
                    $values['comment'] = $candidate->comment;
                    $values['unplanned'] = $candidate->unplanned;
                }

                $candidate->fill($values);
                $candidate->version = ((int) $candidate->version) + 1;
                $candidate->save();

                $this->syncReminders($candidate, $reminders);

                $type = $candidate->wasChanged('date') || $candidate->wasChanged('time')
                    ? 'Report du créneau'
                    : 'Modification';

                $this->record($candidate, $user, $type, $before);
            }

            return $task->fresh();
        });
    }

    public function duplicate(User $user, Task $task): Task
    {
        $input = $task->toArray();
        $input['title'] = $task->title.' — copie';
        $input['result'] = TaskResult::Todo->value;
        $input['comment'] = '';
        $input['unplanned'] = false;
        $input['repeat'] = 'none';
        $input['reminder_delays'] = $task->reminders()->pluck('minutes_before')->all();

        return $this->create($user, $input)->first();
    }

    public function remove(User $user, Task $task): void
    {
        DB::transaction(function () use ($user, $task): void {
            $this->record($task, $user, 'Suppression', $this->snapshot($task));
            $task->delete();
        });
    }

    public function restore(User $user, Task $task): Task
    {
        DB::transaction(function () use ($user, $task): void {
            $before = $this->snapshot($task);
            $task->restore();
            $task->version = ((int) $task->version) + 1;
            $task->save();
            $this->record($task, $user, 'Restauration', $before);
        });

        return $task->fresh();
    }

    public function setResult(User $user, Task $task, string $result, ?string $comment = null): Task
    {
        if (! in_array($result, TaskResult::values(), true)) {
            throw ValidationException::withMessages(['result' => 'Réalisation non reconnue.']);
        }

        DB::transaction(function () use ($user, $task, $result, $comment): void {
            $this->record($task, $user, 'Réalisation', $this->snapshot($task));
            $task->result = $result;

            if ($comment !== null) {
                $task->comment = $comment;
            }

            $task->version = ((int) $task->version) + 1;
            $task->save();
        });

        return $task->fresh();
    }

    public function normalize(array $input, User $user): array
    {
        $title = trim((string) ($input['title'] ?? ''));

        if ($title === '') {
            throw ValidationException::withMessages(['title' => 'Saisissez un titre.']);
        }

        if (mb_strlen($title) > 500) {
            throw ValidationException::withMessages(['title' => 'Le titre ne doit pas dépasser 500 caractères.']);
        }

        $date = $this->dateOrFail($input['date'] ?? null, 'date');
        $endDate = $this->dateOrFail($input['end_date'] ?? null, 'end_date');
        $time = $this->timeOrFail($input['time'] ?? null, 'time');
        $endTime = $this->timeOrFail($input['end_time'] ?? null, 'end_time');
        $allDay = $this->bool($input['all_day'] ?? false);

        if ($allDay) {
            $time = null;
            $endTime = null;
        }

        if ($time && ! $date) {
            throw ValidationException::withMessages(['time' => 'Ajoutez une date pour programmer cette heure.']);
        }

        if ($endTime && ! $time) {
            throw ValidationException::withMessages(['end_time' => 'Précisez une heure de début.']);
        }

        if ($endDate && ! $date) {
            throw ValidationException::withMessages(['end_date' => 'Précisez la date de début.']);
        }

        if ($date && $endDate && $endDate < $date) {
            throw ValidationException::withMessages(['end_date' => 'La date de fin doit suivre la date de début.']);
        }

        if ($time && $endTime && ! $endDate && $endTime <= $time) {
            throw ValidationException::withMessages([
                'end_time' => 'La fin doit être après le début. Pour une activité nocturne, indiquez la date du lendemain.',
            ]);
        }

        $duration = $this->nullableInt($input['duration'] ?? null, 1, 10080, 'duration');
        $marginMode = ($input['margin_mode'] ?? 'minutes') === 'percent' ? 'percent' : 'minutes';
        $marginValue = $this->nullableFloat($input['margin_value'] ?? $input['margin'] ?? 0, 0, $marginMode === 'percent' ? 1000 : 10080, 'margin_value');
        $margin = $marginMode === 'percent'
            ? round(((float) ($duration ?? 0) * $marginValue) / 100, 2)
            : round($marginValue, 2);
        $travel = (int) $this->nullableInt($input['travel'] ?? 0, 0, 10080, 'travel');
        $supervision = (int) $this->nullableInt($input['supervision'] ?? 0, 0, 10080, 'supervision');
        $important = $this->nullableBool($input['important'] ?? null);
        $urgent = $this->nullableBool($input['urgent'] ?? null);
        $decision = (string) ($input['decision'] ?? TaskDecision::Execute->value);
        $result = (string) ($input['result'] ?? TaskResult::Todo->value);

        if (! in_array($decision, TaskDecision::values(), true)) {
            throw ValidationException::withMessages(['decision' => 'Décision non reconnue.']);
        }

        if (! in_array($result, TaskResult::values(), true)) {
            throw ValidationException::withMessages(['result' => 'Réalisation non reconnue.']);
        }

        $goalId = null;

        if (! empty($input['goal_id'])) {
            $goalId = (int) $input['goal_id'];
            $exists = Goal::where('user_id', $user->id)->whereKey($goalId)->exists();

            if (! $exists) {
                throw ValidationException::withMessages(['goal_id' => 'Objectif introuvable.']);
            }
        }

        $priorityOrder = (int) $this->nullableInt($input['order'] ?? $input['priority_order'] ?? 0, 0, 9999, 'order');
        $deadline = $this->dateOrFail($input['deadline'] ?? null, 'deadline');

        if ($time && $duration !== null && ! $endTime) {
            $start = $this->time->combine($date, $time);

            if ($start) {
                $computedEnd = $start->addMinutes($duration);

                if ($computedEnd->format('Y-m-d') !== $date) {
                    $endDate = $computedEnd->format('Y-m-d');
                }
            }
        }

        return [
            'title' => $title,
            'date' => $date,
            'time' => $time,
            'end_date' => $endDate,
            'end_time' => $endTime,
            'all_day' => $allDay,
            'duration' => $duration,
            'margin' => $margin,
            'margin_mode' => $marginMode,
            'margin_value' => $marginValue,
            'travel' => $travel,
            'supervision' => $supervision,
            'important' => $important,
            'urgent' => $urgent,
            'priority_order' => $priorityOrder,
            'category' => $this->nullableString($input['category'] ?? null, 100),
            'location' => $this->nullableString($input['location'] ?? null, 500),
            'notes' => $this->nullableString($input['notes'] ?? null, 20000),
            'decision' => $decision,
            'result' => $result,
            'comment' => $this->nullableString($input['comment'] ?? null, 20000),
            'unplanned' => $this->bool($input['unplanned'] ?? false),
            'fixed' => $this->bool($input['fixed'] ?? false),
            'deadline' => $deadline,
            'delegate_to' => $this->nullableString($input['delegate_to'] ?? null, 200),
            'goal_id' => $goalId,
        ];
    }

    /**
     * @return array<int, int>|null
     */
    public function normalizeReminders(array $input): ?array
    {
        if (! array_key_exists('reminder_delays', $input)) {
            return null;
        }

        $values = $input['reminder_delays'];

        if ($values === null) {
            return [];
        }

        if (is_string($values)) {
            $values = array_filter(array_map('trim', explode(',', $values)), fn ($value) => $value !== '');
        }

        if (! is_array($values)) {
            throw ValidationException::withMessages(['reminder_delays' => 'Les rappels doivent être une liste de minutes.']);
        }

        $out = [];

        foreach ($values as $value) {
            $minutes = (int) $value;

            if ((string) $minutes !== (string) $value && ! is_int($value)) {
                throw ValidationException::withMessages(['reminder_delays' => 'Les rappels doivent être des minutes entières.']);
            }

            if ($minutes < 0 || $minutes > 10080) {
                throw ValidationException::withMessages(['reminder_delays' => 'Les rappels doivent être compris entre 0 et 10 080 minutes.']);
            }

            $out[] = $minutes;
        }

        $out = array_values(array_unique($out));
        sort($out);

        return $out;
    }

    public function syncReminders(Task $task, ?array $delays): void
    {
        if ($delays === null) {
            return;
        }

        $task->reminders()->delete();

        foreach ($delays as $delay) {
            $task->reminders()->create(['minutes_before' => $delay]);
        }
    }

    public function record(Task $task, User $user, string $type, array $before): void
    {
        TaskHistory::create([
            'task_id' => $task->id,
            'user_id' => $user->id,
            'type' => $type,
            'before' => $before,
            'created_at' => now(),
        ]);
    }

    public function snapshot(Task $task): array
    {
        return [
            'title' => $task->title,
            'date' => $task->date?->format('Y-m-d'),
            'time' => $task->time,
            'end_date' => $task->end_date?->format('Y-m-d'),
            'end_time' => $task->end_time,
            'all_day' => (bool) $task->all_day,
            'duration' => $task->duration,
            'margin' => $task->margin,
            'margin_mode' => $task->margin_mode,
            'margin_value' => $task->margin_value,
            'travel' => $task->travel,
            'supervision' => $task->supervision,
            'important' => $task->important,
            'urgent' => $task->urgent,
            'priority_order' => $task->priority_order,
            'category' => $task->category,
            'location' => $task->location,
            'notes' => $task->notes,
            'decision' => $task->decision,
            'result' => $task->result,
            'comment' => $task->comment,
            'unplanned' => (bool) $task->unplanned,
            'fixed' => (bool) $task->fixed,
            'deadline' => $task->deadline?->format('Y-m-d'),
            'delegate_to' => $task->delegate_to,
            'goal_id' => $task->goal_id,
            'reminders' => $task->reminders()->pluck('minutes_before')->all(),
        ];
    }

    /**
     * @return Collection<int, Task>
     */
    private function candidates(Task $task, string $scope): Collection
    {
        if (! $task->task_series_id || $scope === 'one') {
            return collect([$task]);
        }

        $query = Task::where('user_id', $task->user_id)
            ->where('task_series_id', $task->task_series_id);

        if ($scope === 'following' && $task->date) {
            $query->whereDate('date', '>=', $task->date->format('Y-m-d'));
        }

        return $query->orderBy('date')->get();
    }

    private function shiftDate(?string $date, string $frequency, int $steps): ?string
    {
        if (! $date) {
            return null;
        }

        $carbon = CarbonImmutable::parse($date);

        $shifted = match ($frequency) {
            'weekly' => $carbon->addDays($steps * 7),
            'monthly' => $carbon->addMonthsNoOverflow($steps),
            default => $carbon->addDays($steps),
        };

        return $shifted->format('Y-m-d');
    }

    private function diffDays(string $from, string $to): int
    {
        return (int) CarbonImmutable::parse($from)->diffInDays(CarbonImmutable::parse($to), false);
    }

    private function dateOrFail(mixed $value, string $field): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $date = $this->time->dateString($value);

        if ($date === null) {
            throw ValidationException::withMessages([$field => 'Date non reconnue.']);
        }

        return $date;
    }

    private function timeOrFail(mixed $value, string $field): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (! preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', (string) $value)) {
            throw ValidationException::withMessages([$field => 'Horaire non reconnu.']);
        }

        return (string) $value;
    }

    private function nullableInt(mixed $value, int $min, int $max, string $field): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (! is_numeric($value)) {
            throw ValidationException::withMessages([$field => 'Valeur numérique attendue.']);
        }

        $number = (int) $value;

        if ((string) $number !== (string) $value && ! is_int($value)) {
            throw ValidationException::withMessages([$field => 'Valeur entière attendue.']);
        }

        if ($number < $min || $number > $max) {
            throw ValidationException::withMessages([$field => 'Valeur hors limites.']);
        }

        return $number;
    }

    private function nullableFloat(mixed $value, float $min, float $max, string $field): float
    {
        if ($value === null || $value === '') {
            return 0.0;
        }

        if (! is_numeric($value)) {
            throw ValidationException::withMessages([$field => 'Valeur numérique attendue.']);
        }

        $number = (float) $value;

        if ($number < $min || $number > $max) {
            throw ValidationException::withMessages([$field => 'Valeur hors limites.']);
        }

        return $number;
    }

    private function nullableBool(mixed $value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_bool($value)) {
            return $value;
        }

        if (in_array($value, [1, '1', 'true', 'on', 'yes'], true)) {
            return true;
        }

        if (in_array($value, [0, '0', 'false', 'off', 'no'], true)) {
            return false;
        }

        throw ValidationException::withMessages(['important' => 'Valeur booléenne attendue.']);
    }

    private function bool(mixed $value): bool
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    private function nullableString(mixed $value, int $max): ?string
    {
        if ($value === null) {
            return null;
        }

        $string = trim((string) $value);

        if ($string === '') {
            return null;
        }

        if (mb_strlen($string) > $max) {
            throw ValidationException::withMessages(['text' => 'Un texte dépasse la taille autorisée.']);
        }

        return $string;
    }
}
