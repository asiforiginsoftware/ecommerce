<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuthApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(string $email = 'admin@example.com', string $password = 'SecretPass123!'): User
    {
        $user = new User([
            'name' => 'Site Admin',
            'email' => $email,
            'password' => Hash::make($password),
        ]);
        $user->is_admin = true;
        $user->save();

        return $user;
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/admin/me')->assertStatus(401);
        $this->getJson('/api/admin/dashboard')->assertStatus(401);
    }

    public function test_invalid_password_returns_401(): void
    {
        $this->createAdmin();

        $this->postJson('/api/admin/login', [
            'email' => 'admin@example.com',
            'password' => 'wrong-password',
        ])->assertStatus(401)
            ->assertJson(['message' => 'Invalid email or password.']);
    }

    public function test_non_admin_user_cannot_login_to_admin_api(): void
    {
        User::factory()->create([
            'email' => 'customer@example.com',
            'password' => Hash::make('SecretPass123!'),
        ]);

        $this->postJson('/api/admin/login', [
            'email' => 'customer@example.com',
            'password' => 'SecretPass123!',
        ])->assertStatus(401);
    }

    public function test_admin_can_login_access_dashboard_and_logout(): void
    {
        $this->createAdmin();

        $loginResponse = $this->postJson('/api/admin/login', [
            'email' => 'admin@example.com',
            'password' => 'SecretPass123!',
        ])->assertOk()
            ->assertJsonStructure([
                'token',
                'admin' => ['id', 'name', 'email', 'role'],
            ]);

        $token = $loginResponse->json('token');

        $this->withToken($token)
            ->getJson('/api/admin/me')
            ->assertOk()
            ->assertJsonPath('admin.email', 'admin@example.com');

        $this->withToken($token)
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'admin',
                'server' => [
                    'laravel_version',
                    'php_version',
                    'database_driver',
                    'admin_count',
                    'active_tokens',
                    'server_time',
                ],
            ]);

        $this->withToken($token)
            ->postJson('/api/admin/logout')
            ->assertOk();

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/admin/me')
            ->assertStatus(401);
    }
}
