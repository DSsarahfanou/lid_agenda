<?php

namespace App\Services;

use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;

class CalendarService
{
    public function __construct(private readonly TimeService $time)
    {
    }

    public function exportIcs(User $user): string
    {
        $settings = $user->settings;
        $tasks = $user->tasks()
            ->with('reminders')
            ->whereNotNull('date')
            ->where('unplanned', false)
            ->where('decision', '!=', 'abandon')
            ->orderBy('date')
            ->orderBy('time')
            ->get();

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//LiD-Label//LiD-Agenda//FR',
            'CALSCALE:GREGORIAN',
        ];

        foreach ($tasks as $task) {
            $lines[] = 'BEGIN:VEVENT';
            $lines[] = 'UID:lid-'.$task->id.'-'.($task->created_at?->timestamp ?? $task->date->timestamp).'@lid-agenda';
            $lines[] = 'DTSTAMP:'.now()->utc()->format('Ymd\THis\Z');
            $lines[] = 'SUMMARY:'.$this->escape($task->title);

            if (! $task->time || $task->all_day) {
                $endDate = $task->end_date ?? $task->date;
                $lines[] = 'DTSTART;VALUE=DATE:'.$task->date->format('Ymd');
                $lines[] = 'DTEND;VALUE=DATE:'.CarbonImmutable::parse($endDate)->addDay()->format('Ymd');
            } else {
                $start = $this->time->combine($task->date->format('Y-m-d'), $task->time);
                $end = $start?->addMinutes($task->duration ?? 30);

                if ($task->end_time) {
                    $end = $this->time->combine(
                        $task->end_date?->format('Y-m-d') ?? $task->date->format('Y-m-d'),
                        $task->end_time
                    );
                }

                $lines[] = 'DTSTART:'.$start?->format('Ymd\THis');
                $lines[] = 'DTEND:'.$end?->format('Ymd\THis');

                $delays = $task->reminders->pluck('minutes_before')->all();

                if (empty($delays) && $settings?->reminders) {
                    $delays = array_values(array_unique(array_filter([
                        (int) ($settings->lead ?? 0),
                        ...($settings->default_delays ?? []),
                    ], fn ($value) => $value !== null)));
                }

                foreach (array_values(array_unique($delays)) as $delay) {
                    $lines[] = 'BEGIN:VALARM';
                    $lines[] = 'ACTION:DISPLAY';
                    $lines[] = 'DESCRIPTION:'.$this->escape($task->title);
                    $lines[] = 'TRIGGER:-PT'.(int) $delay.'M';
                    $lines[] = 'END:VALARM';
                }
            }

            if ($task->notes) {
                $lines[] = 'DESCRIPTION:'.$this->escape($task->notes);
            }

            if ($task->location) {
                $lines[] = 'LOCATION:'.$this->escape($task->location);
            }

            $lines[] = 'END:VEVENT';
        }

        $lines[] = 'END:VCALENDAR';

        return implode("\r\n", array_map($this->fold(...), $lines))."\r\n";
    }

    public function exportCsv(User $user): string
    {
        $stream = fopen('php://temp', 'r+');
        fputcsv($stream, ['titre', 'date', 'heure', 'durée', 'lieu', 'notes'], ';');

        foreach ($user->tasks()->orderBy('date')->orderBy('time')->get() as $task) {
            fputcsv($stream, [
                $task->title,
                $task->date?->format('Y-m-d'),
                $task->time,
                $task->duration,
                $task->location,
                $task->notes,
            ], ';');
        }

        rewind($stream);
        $csv = stream_get_contents($stream);
        fclose($stream);

        return "\u{FEFF}".$csv;
    }

    private function escape(?string $value): string
    {
        return str_replace(
            ["\\", "\n", "\r", ';', ','],
            ["\\\\", '\\n', '', '\\;', '\\,'],
            (string) $value
        );
    }

    private function fold(string $line): string
    {
        $chars = preg_split('//u', $line, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $parts = [];
        $chunk = '';
        $bytes = 0;

        foreach ($chars as $char) {
            $length = strlen($char);

            if ($bytes + $length > 73) {
                $parts[] = $chunk;
                $chunk = ' ';
                $bytes = 1;
            }

            $chunk .= $char;
            $bytes += $length;
        }

        $parts[] = $chunk;

        return implode("\r\n", $parts);
    }
}
