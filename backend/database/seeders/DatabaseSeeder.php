<?php

namespace Database\Seeders;

use App\Models\AvailabilitySlot;
use App\Models\Goal;
use App\Models\Publication;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::create([
            'name' => 'Démo LiD',
            'email' => 'demo@lid-agenda.test',
            'password' => 'password',
            'timezone' => 'Africa/Porto-Novo',
            'email_verified_at' => now(),
        ]);

        $user->settings()->update([
            'first_day' => 1,
            'start_hour' => 6,
            'end_hour' => 22,
            'availability' => [120, 180, 180, 180, 180, 120, 0],
            'default_delays' => [10, 30],
            'morning' => true,
            'thought' => true,
        ]);

        foreach ([1, 2, 3, 4, 5] as $day) {
            AvailabilitySlot::create([
                'user_id' => $user->id,
                'day' => $day,
                'start' => '08:00',
                'end' => '12:00',
                'label' => 'Matinée de travail',
                'type' => 'available',
            ]);

            AvailabilitySlot::create([
                'user_id' => $user->id,
                'day' => $day,
                'start' => '12:00',
                'end' => '13:00',
                'label' => 'Pause déjeuner',
                'type' => 'protected',
            ]);
        }

        $goal = Goal::create([
            'user_id' => $user->id,
            'title' => 'Publier deux articles ce mois',
            'description' => 'Objectif de démonstration.',
            'horizon' => 'short',
            'deadline' => now()->addDays(20)->format('Y-m-d'),
            'mode' => 'manual',
            'progress' => 40,
        ]);

        $longGoal = Goal::create([
            'user_id' => $user->id,
            'title' => 'Structurer mon activité de veille',
            'horizon' => 'medium',
            'mode' => 'linked',
            'deadline' => now()->addMonths(3)->format('Y-m-d'),
        ]);

        $today = now()->startOfDay();

        Task::create([
            'user_id' => $user->id,
            'goal_id' => $goal->id,
            'title' => 'Rédiger la note de veille',
            'date' => $today->format('Y-m-d'),
            'time' => '09:00',
            'duration' => 90,
            'margin' => 10,
            'travel' => 0,
            'important' => true,
            'urgent' => false,
            'category' => 'Rédaction',
            'result' => 'progress',
            'decision' => 'execute',
        ]);

        Task::create([
            'user_id' => $user->id,
            'goal_id' => $longGoal->id,
            'title' => 'Point avec l’équipe',
            'date' => $today->format('Y-m-d'),
            'time' => '14:00',
            'duration' => 60,
            'travel' => 15,
            'important' => true,
            'urgent' => true,
            'location' => 'Visioconférence',
            'decision' => 'execute',
        ]);

        Task::create([
            'user_id' => $user->id,
            'title' => 'Relancer le partenaire',
            'date' => $today->addDay()->format('Y-m-d'),
            'time' => '10:30',
            'duration' => 20,
            'important' => false,
            'urgent' => true,
            'decision' => 'delegate',
            'delegate_to' => 'Awa',
            'supervision' => 10,
        ]);

        Task::create([
            'user_id' => $user->id,
            'title' => 'Journée de formation',
            'date' => $today->addDays(3)->format('Y-m-d'),
            'all_day' => true,
            'important' => true,
            'urgent' => false,
            'decision' => 'execute',
        ]);

        Publication::create([
            'user_id' => $user->id,
            'title' => 'Appel à candidatures — Veille technologique',
            'url' => 'https://exemple.test/appel-a-candidatures',
            'kind' => 'opportunity',
            'coverage' => 'international',
            'country' => 'Bénin',
            'entity' => 'LiD Label',
            'summary' => 'Opportunité de démonstration pour tester le module Publications.',
            'deadline' => $today->addDays(12)->format('Y-m-d'),
            'author' => 'Démo LiD',
            'status' => 'published',
            'submitted_at' => now(),
            'published_at' => now(),
        ]);
    }
}
