<?php

namespace App\Services;

use App\Models\Task;
use Carbon\CarbonImmutable;

class TimeService
{
    public function minutes(?string $time): ?int
    {
        if ($time === null || $time === '') {
            return null;
        }

        [$hours, $minutes] = array_map('intval', explode(':', $time));

        return ($hours * 60) + $minutes;
    }

    public function combine(?string $date, ?string $time): ?CarbonImmutable
    {
        if ($date === null || $date === '' || $time === null || $time === '') {
            return null;
        }

        return CarbonImmutable::createFromFormat('!Y-m-d H:i', $date.' '.$time);
    }

    /**
     * @return array{start: CarbonImmutable, end: ?CarbonImmutable}|null
     */
    public function scheduled(Task $task): ?array
    {
        if (! $task->date || ! $task->time || $task->all_day) {
            return null;
        }

        $start = $this->combine($task->date->format('Y-m-d'), $task->time);

        if (! $start) {
            return null;
        }

        $end = null;

        if ($task->end_time) {
            $endDate = $task->end_date?->format('Y-m-d') ?? $task->date->format('Y-m-d');
            $end = $this->combine($endDate, $task->end_time);
        } elseif ($task->duration !== null) {
            $end = $start->addMinutes($task->duration);
        }

        return ['start' => $start, 'end' => $end];
    }

    public function dateString(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            $date = CarbonImmutable::createFromFormat('!Y-m-d', (string) $value);
        } catch (\Throwable) {
            return null;
        }

        if (! $date || $date->format('Y-m-d') !== (string) $value) {
            return null;
        }

        return $date->format('Y-m-d');
    }

    public function dateTimeString(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $date = CarbonImmutable::parse((string) $value);

        return $date->format('Y-m-d H:i:s');
    }
}
