<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserAccessApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): User
    {
        $admin = new User([
            'name' => 'Root Admin',
            'email' => 'root@example.com',
            'password' => Hash::make('AdminPass123!'),
        ]);
        $admin->role = 'admin';
        $admin->is_admin = true;
        $admin->is_active = true;
        $admin->save();

        return $admin;
    }

    public function test_admin_can_create_suspend_and_delete_employee_account(): void
    {
        $admin = $this->createAdmin();
        $token = $admin->createToken('test', ['admin'])->plainTextToken;

        $createRes = $this->withToken($token)->postJson('/api/admin/users', [
            'name' => 'Rohan Sharma',
            'email' => 'rohan@example.com',
            'role' => 'employee',
            'password' => 'EmployeePass123!',
        ])->assertStatus(201)
            ->assertJsonPath('user.role', 'employee')
            ->assertJsonPath('user.is_active', true);

        $employeeId = $createRes->json('user.id');

        $this->withToken($token)->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonCount(2, 'users');

        $this->withToken($token)->patchJson("/api/admin/users/{$employeeId}", [
            'is_active' => false,
        ])->assertOk()
            ->assertJsonPath('user.is_active', false);

        $this->withToken($token)->deleteJson("/api/admin/users/{$employeeId}")
            ->assertOk();

        $this->assertDatabaseMissing('users', ['id' => $employeeId]);
    }

    public function test_admin_cannot_suspend_demote_or_delete_self(): void
    {
        $admin = $this->createAdmin();
        $token = $admin->createToken('test', ['admin'])->plainTextToken;

        $this->withToken($token)->patchJson("/api/admin/users/{$admin->id}", [
            'role' => 'employee',
        ])->assertStatus(422);

        $this->withToken($token)->patchJson("/api/admin/users/{$admin->id}", [
            'is_active' => false,
        ])->assertStatus(422);

        $this->withToken($token)->deleteJson("/api/admin/users/{$admin->id}")
            ->assertStatus(422);
    }

    public function test_suspended_admin_token_is_blocked(): void
    {
        $admin = $this->createAdmin();
        $token = $admin->createToken('test', ['admin'])->plainTextToken;
        $admin->is_active = false;
        $admin->save();

        $this->withToken($token)->getJson('/api/admin/users')
            ->assertStatus(403);
    }
}
