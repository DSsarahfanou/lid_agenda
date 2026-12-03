<?php

namespace App\Console\Commands;

use App\Models\Task;
use App\Models\User;
use App\Services\PushService;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class SendScheduledNotifications extends Command
{
    protected $signature = 'lid:send-notifications {--dry-run : Affiche les notifications sans les envoyer}';

    protected $description = 'Envoie les rappels d’activités et les briefs quotidiens par notification push.';

    private const THOUGHTS = [
        'Une journée bien commencée est déjà à moitié réussie.',
        'Ce qui compte n’est pas d’aller vite, mais d’aller vers ce qui compte.',
        'Choisissez une priorité, puis protégez-la.',
        'La clarté vaut mieux que la quantité.',
        'Un petit pas régulier vaut mieux qu’un grand saut oublié.',
        'Dire non à l’urgence, c’est dire oui à l’important.',
        'Planifier, c’est décider à l’avance de ce qui mérite votre temps.',
        'La marge n’est pas du temps perdu : c’est de la respiration.',
        'Ce qui est mesuré s’améliore ; ce qui est écrit se réalise.',
        'Terminez une chose avant d’en commencer trois.',
    ];

    public function handle(PushService $push): int
    {
        if (! $push->configured()) {
            $this->warn('Clés VAPID absentes : configurez VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY.');

            return self::SUCCESS;
        }

        $dryRun = (bool) $this->option('dry-run');
        $total = 0;

        User::query()
            ->whereHas('pushSubscriptions')
            ->with(['settings', 'pushSubscriptions'])
            ->chunkById(100, function ($users) use ($push, $dryRun, &$total): void {
                foreach ($users as $user) {
                    $total += $this->processUser($user, $push, $dryRun);
                }
            });

        $this->info($dryRun
            ? "{$total} notification(s) à envoyer (simulation)."
            : "{$total} notification(s) envoyée(s).");

        return self::SUCCESS;
    }

    private function processUser(User $user, PushService $push, bool $dryRun): int
    {
        $settings = $user->settings;
        $timezone = $user->timezone ?: (string) config('app.timezone');
        $now = CarbonImmutable::now($timezone);

        if (! ($settings?->notifications ?? false)) {
            return 0;
        }

        $sent = 0;

        if ($settings?->reminders ?? true) {
            $sent += $this->taskReminders($user, $settings, $now, $timezone, $push, $dryRun);
        }

        if ($settings?->morning && $this->timeMatches($now, (string) $settings->morning_time)) {
            $key = "lid:morning:{$user->id}:{$now->toDateString()}";

            if ($dryRun || Cache::add($key, true, $now->endOfDay())) {
                $tasks = Task::query()
                    ->where('user_id', $user->id)
                    ->whereDate('date', $now->toDateString())
                    ->whereNotIn('result', ['done', 'notdone'])
                    ->orderBy('time')
                    ->limit(3)
                    ->get(['id', 'title', 'time']);

                $body = $tasks->isEmpty()
                    ? 'Aucune activité prévue aujourd’hui. Une page blanche à remplir avec intention.'
                    : 'Aujourd’hui : '.$tasks
                        ->map(fn (Task $task) => ($task->time ? $task->time.' ' : '').$task->title)
                        ->implode(' · ');

                $sent += $this->deliver($user, [
                    'title' => 'Votre journée LiD',
                    'body' => $body,
                    'url' => '/app',
                    'tag' => "lid-morning-{$now->toDateString()}",
                ], $push, $dryRun);
            }
        }

        if ($settings?->thought && $this->timeMatches($now, (string) $settings->thought_time)) {
            $key = "lid:thought:{$user->id}:{$now->toDateString()}";

            if ($dryRun || Cache::add($key, true, $now->endOfDay())) {
                $index = ((int) $now->format('z')) % count(self::THOUGHTS);

                $sent += $this->deliver($user, [
                    'title' => 'Pensée du jour',
                    'body' => self::THOUGHTS[$index],
                    'url' => '/app',
                    'tag' => "lid-thought-{$now->toDateString()}",
                ], $push, $dryRun);
            }
        }

        return $sent;
    }

    private function taskReminders(
        User $user,
        $settings,
        CarbonImmutable $now,
        string $timezone,
        PushService $push,
        bool $dryRun,
    ): int {
        $tasks = Task::query()
            ->where('user_id', $user->id)
            ->whereDate('date', $now->toDateString())
            ->whereNotNull('time')
            ->where('all_day', false)
            ->whereNotIn('result', ['done', 'notdone'])
            ->whereHas('reminders')
            ->with('reminders')
            ->get();

        $sent = 0;

        foreach ($tasks as $task) {
            $start = CarbonImmutable::parse(
                $task->date->format('Y-m-d').' '.$task->time,
                $timezone,
            );

            foreach ($task->reminders as $reminder) {
                $due = $start->subMinutes((int) $reminder->minutes_before);

                if ($now->lessThan($due) || $now->greaterThanOrEqualTo($due->addMinutes(2))) {
                    continue;
                }

                $key = "lid:reminder:{$task->id}:{$reminder->minutes_before}:{$task->date->format('Y-m-d')}";

                if (! $dryRun && ! Cache::add($key, true, $now->addDay())) {
                    continue;
                }

                $delay = (int) $reminder->minutes_before;
                $when = $delay === 0
                    ? 'C’est maintenant'
                    : ($delay >= 1440
                        ? 'Demain'
                        : "Dans {$delay} min");

                $body = trim(implode(' · ', array_filter([
                    $when,
                    $task->time,
                    $task->location,
                ])));

                $sent += $this->deliver($user, [
                    'title' => $task->title,
                    'body' => $body !== '' ? $body : 'Votre activité commence bientôt.',
                    'url' => '/app/agenda',
                    'tag' => "lid-task-{$task->id}-{$delay}",
                ], $push, $dryRun);
            }
        }

        return $sent;
    }

    /**
     * @param  array{title: string, body: string, url: string, tag: string}  $payload
     */
    private function deliver(User $user, array $payload, PushService $push, bool $dryRun): int
    {
        if ($dryRun) {
            $this->line("[simulation] {$user->email} — {$payload['title']} : {$payload['body']}");

            return 1;
        }

        return $push->send($user, $payload);
    }

    private function timeMatches(CarbonImmutable $now, string $time): bool
    {
        if (! preg_match('/^\d{2}:\d{2}$/', $time)) {
            return false;
        }

        [$hours, $minutes] = array_map('intval', explode(':', $time));
        $target = $now->setTime($hours, $minutes);

        return $now->greaterThanOrEqualTo($target) && $now->lessThan($target->addMinutes(2));
    }
}
