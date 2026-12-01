<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_can_register_and_receive_a_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Awa',
            'email' => 'AWA@example.test',
            'password' => 'secret-password',
            'password_confirmation' => 'secret-password',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'awa@example.test')
            ->assertJsonStructure(['user' => ['id', 'name', 'email', 'timezone'], 'settings', 'token']);

        $this->assertDatabaseHas('users', ['email' => 'awa@example.test']);
        $this->assertDatabaseHas('user_settings', ['user_id' => $response->json('user.id')]);
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        User::factory()->create(['email' => 'demo@example.test', 'password' => 'good-password']);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'demo@example.test',
            'password' => 'bad-password',
        ])->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_authenticated_user_can_read_profile(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('settings.first_day', 1);
    }

    public function test_guest_cannot_read_tasks(): void
    {
        $this->getJson('/api/v1/tasks')->assertUnauthorized();
    }
}
