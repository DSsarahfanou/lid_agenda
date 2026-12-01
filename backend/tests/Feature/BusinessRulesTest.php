<?php

namespace Tests\Feature;

use App\Models\AvailabilitySlot;
use App\Models\Task;
use App\Models\User;
use App\Services\ChargeCalculator;
use App\Services\TimeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BusinessRulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_time_service_rejects_invalid_dates(): void
    {
        $time = new TimeService();

        $this->assertSame(570, $time->minutes('09:30'));
        $this->assertNull($time->minutes(null));
        $this->assertSame('2026-12-01', $time->dateString('2026-12-01'));
        $this->assertNull($time->dateString('2026-02-30'));
        $this->assertNull($time->dateString('01/12/2026'));
    }

    public function test_charge_sums_durations_and_margins(): void
    {
        $user = User::factory()->create();
        $user->settings()->update(['availability' => [0, 480, 480, 480, 480, 480, 0]]);

        Task::create([
            'user_id' => $user->id,
            'title' => 'Réunion',
            'date' => '2026-12-01',
            'time' => '09:00',
            'duration' => 90,
            'margin' => 10,
            'travel' => 20,
        ]);

        Task::create([
            'user_id' => $user->id,
            'title' => 'Sans durée',
            'date' => '2026-12-01',
            'time' => '14:00',
        ]);

        Task::create([
            'user_id' => $user->id,
            'title' => 'Déléguée',
            'date' => '2026-12-02',
            'duration' => 60,
            'decision' => 'delegate',
            'supervision' => 15,
            'margin' => 999,
            'travel' => 999,
        ]);

        $result = app(ChargeCalculator::class)->compute($user, '2026-11-30', '2026-12-04');

        // 90 minutes + 10 margin + 20 travel on day one, 15 supervision on day two.
        $this->assertSame(135.0, $result['total']);
        $this->assertSame(1, $result['missing']);
        $this->assertSame(2400, $result['capacity']);
        $this->assertSame(0, $result['excess']);
    }

    public function test_protected_slots_are_removed_from_capacity(): void
    {
        $user = User::factory()->create();
        $user->settings()->update(['availability' => [null, null, null, null, null, null, null]]);

        AvailabilitySlot::create([
            'user_id' => $user->id,
            'day' => 2,
            'start' => '08:00',
            'end' => '12:00',
            'type' => 'available',
        ]);
        AvailabilitySlot::create([
            'user_id' => $user->id,
            'day' => 2,
            'start' => '10:00',
            'end' => '11:00',
            'type' => 'protected',
        ]);

        $result = app(ChargeCalculator::class)->compute($user, '2026-12-01', '2026-12-01');

        $this->assertSame(180, $result['capacity']);
        $this->assertSame(0.0, $result['total']);
    }

    public function test_bilan_reports_completion_stats(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        foreach (['done', 'partial', 'todo'] as $result) {
            Task::create([
                'user_id' => $user->id,
                'title' => 'Tâche '.$result,
                'date' => '2026-12-02',
                'result' => $result,
            ]);
        }

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/bilan?from=2026-12-01&to=2026-12-07')
            ->assertOk()
            ->assertJsonPath('stats.done', 1)
            ->assertJsonPath('stats.partial', 1)
            ->assertJsonPath('stats.other', 1)
            ->assertJsonPath('stats.total', 3);
    }

    public function test_ics_export_contains_events_and_alarms(): void
    {
        $user = User::factory()->create();
        $user->settings()->update(['reminders' => true, 'lead' => 10]);
        $token = $user->createToken('test')->plainTextToken;

        Task::create([
            'user_id' => $user->id,
            'title' => 'Point équipe',
            'date' => '2026-12-03',
            'time' => '15:00',
            'duration' => 45,
            'location' => 'Bureau',
        ]);

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->get('/api/v1/export/ics');

        $response->assertOk();
        $body = $response->getContent();

        $this->assertStringContainsString('BEGIN:VCALENDAR', $body);
        $this->assertStringContainsString('SUMMARY:Point équipe', $body);
        $this->assertStringContainsString('DTSTART:20261203T150000', $body);
        $this->assertStringContainsString('TRIGGER:-PT10M', $body);
        $this->assertStringContainsString('LOCATION:Bureau', $body);
    }
}
