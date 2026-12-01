<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        return $user;
    }

    public function test_a_recurring_task_creates_all_occurrences(): void
    {
        $this->actingAsUser();

        $response = $this->postJson('/api/v1/tasks', [
            'title' => 'Revue hebdomadaire',
            'date' => '2026-12-07',
            'time' => '09:00',
            'duration' => 60,
            'repeat' => 'weekly',
            'interval' => 1,
            'count' => 3,
            'reminder_delays' => [15, 5],
        ]);

        $response->assertCreated()->assertJsonCount(3, 'data');
        $this->assertSame(
            ['2026-12-07', '2026-12-14', '2026-12-21'],
            array_column($response->json('data'), 'date')
        );
        $this->assertSame([5, 15], $response->json('data.0.reminders'));
        $this->assertDatabaseCount('task_series', 1);
    }

    public function test_task_validation_rejects_inconsistent_dates(): void
    {
        $this->actingAsUser();

        $this->postJson('/api/v1/tasks', [
            'title' => 'Incohérent',
            'date' => '2026-12-10',
            'end_date' => '2026-12-09',
        ])->assertStatus(422)->assertJsonValidationErrors('end_date');

        $this->postJson('/api/v1/tasks', [
            'title' => 'Sans titre valide',
            'date' => '2026-12-10',
            'time' => '09:00',
            'end_time' => '08:00',
        ])->assertStatus(422)->assertJsonValidationErrors('end_time');
    }

    public function test_updating_following_occurrences_shifts_the_series(): void
    {
        $this->actingAsUser();

        $created = $this->postJson('/api/v1/tasks', [
            'title' => 'Atelier',
            'date' => '2026-12-01',
            'time' => '10:00',
            'duration' => 30,
            'repeat' => 'daily',
            'count' => 3,
        ])->json('data');

        $second = Task::findOrFail($created[1]['id']);

        $this->patchJson('/api/v1/tasks/'.$second->id, [
            'title' => 'Atelier décalé',
            'date' => '2026-12-03',
            'time' => '10:00',
            'duration' => 30,
            'scope' => 'following',
            'version' => $second->version,
        ])->assertOk()->assertJsonPath('data.title', 'Atelier décalé');

        $this->assertDatabaseHas('tasks', ['id' => $created[1]['id'], 'date' => '2026-12-03']);
        $this->assertDatabaseHas('tasks', ['id' => $created[2]['id'], 'date' => '2026-12-04']);
    }

    public function test_version_conflict_is_reported(): void
    {
        $user = $this->actingAsUser();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Conflit',
            'date' => '2026-12-05',
            'version' => 4,
        ]);

        $this->patchJson('/api/v1/tasks/'.$task->id, [
            'title' => 'Conflit',
            'date' => '2026-12-05',
            'version' => 2,
        ])->assertStatus(422)->assertJsonValidationErrors('version');
    }

    public function test_result_update_records_history(): void
    {
        $user = $this->actingAsUser();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'Terminer le rapport',
            'date' => '2026-12-06',
        ]);

        $this->patchJson('/api/v1/tasks/'.$task->id.'/result', [
            'result' => 'done',
            'comment' => 'Livré',
        ])->assertOk()->assertJsonPath('data.result', 'done');

        $this->assertDatabaseHas('task_histories', [
            'task_id' => $task->id,
            'type' => 'Réalisation',
        ]);
    }

    public function test_deleted_task_can_be_restored(): void
    {
        $user = $this->actingAsUser();
        $task = Task::create([
            'user_id' => $user->id,
            'title' => 'À restaurer',
            'date' => '2026-12-08',
        ]);

        $this->deleteJson('/api/v1/tasks/'.$task->id)->assertNoContent();
        $this->assertSoftDeleted($task);

        $this->postJson('/api/v1/tasks/'.$task->id.'/restore')
            ->assertOk()
            ->assertJsonPath('data.title', 'À restaurer');

        $this->assertNotSoftDeleted($task);
    }

    public function test_user_cannot_touch_another_users_task(): void
    {
        $owner = User::factory()->create();
        $task = Task::create([
            'user_id' => $owner->id,
            'title' => 'Privé',
            'date' => '2026-12-08',
        ]);

        $this->actingAsUser();

        $this->getJson('/api/v1/tasks/'.$task->id)->assertForbidden();
    }
}
