<?php

namespace App\Services;

use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class ChargeCalculator
{
    public function __construct(private readonly TimeService $time)
    {
    }

    /**
     * @return array{total: float, missing: int, unallocated: int, mismatches: int, capacity: ?int, excess: ?float}
     */
    public function compute(User $user, string $from, string $to): array
    {
        $periodStart = CarbonImmutable::parse($from)->startOfDay();
        $periodEnd = CarbonImmutable::parse($to)->endOfDay();
        $settings = $user->settings;
        $slots = $user->availabilitySlots()->get();

        $tasks = $user->tasks()
            ->where('unplanned', false)
            ->where('decision', '!=', 'abandon')
            ->whereDate('date', '<=', $to)
            ->where(function ($query) use ($from): void {
                $query->whereNull('end_date')->orWhereDate('end_date', '>=', $from);
            })
            ->get();

        $total = 0.0;
        $missing = 0;
        $unallocated = 0;
        $mismatches = 0;

        foreach ($tasks as $task) {
            $startsHere = $task->date
                && $task->date->format('Y-m-d') >= $from
                && $task->date->format('Y-m-d') <= $to;

            if ($task->decision === 'delegate') {
                if ($startsHere) {
                    $total += (float) $task->supervision;
                }

                continue;
            }

            if ($startsHere) {
                $total += (float) $task->margin + (float) $task->travel;
            }

            if ($task->duration === null) {
                $missing++;

                continue;
            }

            $plan = $this->time->scheduled($task);

            if ($plan && $plan['end']) {
                $start = $plan['start'];
                $end = $plan['end'];
                $overlap = max(0, min($end->getTimestamp(), $periodEnd->addDay()->startOfDay()->getTimestamp())
                    - max($start->getTimestamp(), $periodStart->getTimestamp()));
                $span = max(1, $end->getTimestamp() - $start->getTimestamp());
                $total += $task->duration * $overlap / $span;

                if (abs(($span / 60) - $task->duration) > 0.01) {
                    $mismatches++;
                }

                continue;
            }

            $endDate = $task->end_date?->format('Y-m-d') ?? $task->date?->format('Y-m-d');
            $fullyInside = $task->date
                && $endDate
                && $task->date->format('Y-m-d') >= $from
                && $endDate <= $to;

            if (! $task->end_date || $task->end_date->format('Y-m-d') === $task->date?->format('Y-m-d') || $fullyInside) {
                $total += $task->duration;
            } else {
                $unallocated++;
            }
        }

        $capacity = null;
        $known = true;

        for ($day = $periodStart; $day->lessThanOrEqualTo($periodEnd); $day = $day->addDay()) {
            $value = $this->capacityForDay($day, $settings, $slots);

            if ($value === null) {
                $known = false;
            } else {
                $capacity = ($capacity ?? 0) + $value;
            }
        }

        $total = round($total, 2);

        return [
            'total' => $total,
            'missing' => $missing,
            'unallocated' => $unallocated,
            'mismatches' => $mismatches,
            'capacity' => $known ? (int) $capacity : null,
            'excess' => $known ? max(0, round($total - (int) $capacity, 2)) : null,
        ];
    }

    private function capacityForDay(CarbonImmutable $day, mixed $settings, Collection $slots): ?int
    {
        $weekday = (int) $day->dayOfWeek;
        $available = $slots->where('day', $weekday)->where('type', 'available')->values();

        if ($available->isEmpty()) {
            $values = $settings?->availability ?? [];
            $value = $values[$weekday] ?? null;

            return $value === null ? null : (int) $value;
        }

        $protected = $slots->where('day', $weekday)->where('type', 'protected')->values();
        $ranges = $this->merge($available->map(fn ($slot) => [
            $this->time->minutes($slot->start),
            $this->time->minutes($slot->end),
        ])->all());

        $total = 0;

        foreach ($ranges as [$start, $end]) {
            $total += $end - $start;

            foreach ($this->merge($protected->map(fn ($slot) => [
                $this->time->minutes($slot->start),
                $this->time->minutes($slot->end),
            ])->all()) as [$protectedStart, $protectedEnd]) {
                $total -= max(0, min($end, $protectedEnd) - max($start, $protectedStart));
            }
        }

        return $total;
    }

    /**
     * @param  array<int, array{0: int, 1: int}>  $ranges
     * @return array<int, array{0: int, 1: int}>
     */
    private function merge(array $ranges): array
    {
        $ranges = array_values(array_filter($ranges, fn ($range) => $range[1] > $range[0]));
        usort($ranges, fn ($a, $b) => $a[0] <=> $b[0]);
        $out = [];

        foreach ($ranges as [$start, $end]) {
            $last = count($out) - 1;

            if ($last >= 0 && $start <= $out[$last][1]) {
                $out[$last][1] = max($out[$last][1], $end);
            } else {
                $out[] = [$start, $end];
            }
        }

        return $out;
    }
}
