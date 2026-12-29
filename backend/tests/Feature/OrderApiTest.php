<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OrderApiTest extends TestCase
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

    public function test_guest_checkout_creates_order_with_mumbai_random_id(): void
    {
        $response = $this->postJson('/api/orders', [
            'customer_name' => 'Aarav Patel',
            'customer_phone' => '9876543210',
            'items' => [
                ['name' => 'Smart Watch', 'price' => 2499, 'quantity' => 2],
                ['name' => 'Sports Shoes', 'price' => 1799, 'quantity' => 1],
            ],
        ])->assertStatus(201);

        $orderCode = $response->json('order.order_code');
        $this->assertMatchesRegularExpression('/^mumbai[0-9]{6}$/', $orderCode);
        $this->assertSame(3, $response->json('order.item_count'));
        $this->assertSame(6797, $response->json('order.total_amount'));
        $this->assertSame('pending', $response->json('order.status'));
    }

    public function test_admin_orders_endpoints_require_auth_and_support_lifecycle(): void
    {
        $this->getJson('/api/admin/orders')->assertStatus(401);

        $createRes = $this->postJson('/api/orders', [
            'items' => [
                ['name' => 'Wireless Headphones', 'price' => 1999, 'quantity' => 1],
            ],
        ])->assertStatus(201);

        $orderId = $createRes->json('order.id');
        $admin = $this->createAdmin();
        $token = $admin->createToken('test', ['admin'])->plainTextToken;

        $this->withToken($token)->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonCount(1, 'orders')
            ->assertJsonPath('summary.total_orders', 1)
            ->assertJsonPath('summary.pending_orders', 1);

        $this->withToken($token)->patchJson("/api/admin/orders/{$orderId}", [
            'status' => 'shipped',
        ])->assertOk()
            ->assertJsonPath('order.status', 'shipped');

        $this->withToken($token)->deleteJson("/api/admin/orders/{$orderId}")
            ->assertOk();

        $this->assertDatabaseMissing('orders', ['id' => $orderId]);
    }
}
