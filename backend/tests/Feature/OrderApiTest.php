<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    private function createCustomer(): User
    {
        $customer = new User([
            'name' => 'Aarav Patel',
            'email' => 'aarav@example.com',
            'phone' => '9876543210',
            'password' => Hash::make('CustomerPass123!'),
        ]);
        $customer->role = 'customer';
        $customer->is_admin = false;
        $customer->is_active = true;
        $customer->save();

        return $customer;
    }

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

    public function test_unauthenticated_checkout_is_rejected(): void
    {
        $this->postJson('/api/orders', [
            'items' => [
                ['name' => 'Smart Watch', 'price' => 2499, 'quantity' => 1],
            ],
        ])->assertStatus(401);
    }

    public function test_authenticated_customer_creates_order_with_mumbai_random_id(): void
    {
        $customer = $this->createCustomer();
        $token = $customer->createToken('customer-storefront', ['customer'])->plainTextToken;

        $response = $this->withToken($token)->postJson('/api/orders', [
            'items' => [
                ['name' => 'Smart Watch', 'price' => 2499, 'quantity' => 2],
                ['name' => 'Sports Shoes', 'price' => 1799, 'quantity' => 1],
            ],
        ])->assertStatus(201);

        $orderCode = $response->json('order.order_code');
        $this->assertMatchesRegularExpression('/^mumbai[0-9]{6}$/', $orderCode);
        $this->assertSame($customer->id, $response->json('order.user_id'));
        $this->assertSame('Aarav Patel', $response->json('order.customer_name'));
        $this->assertSame(3, $response->json('order.item_count'));
        $this->assertSame(6797, $response->json('order.total_amount'));
        $this->assertSame('pending', $response->json('order.status'));
    }

    public function test_admin_orders_endpoints_require_auth_and_support_lifecycle(): void
    {
        $this->getJson('/api/admin/orders')->assertStatus(401);

        $customer = $this->createCustomer();
        $customerToken = $customer->createToken('customer-storefront', ['customer'])->plainTextToken;

        $createRes = $this->withToken($customerToken)->postJson('/api/orders', [
            'items' => [
                ['name' => 'Wireless Headphones', 'price' => 1999, 'quantity' => 1],
            ],
        ])->assertStatus(201);

        $orderId = $createRes->json('order.id');
        $admin = $this->createAdmin();
        $adminToken = $admin->createToken('test', ['admin'])->plainTextToken;
        $this->app['auth']->forgetGuards();

        $this->withToken($adminToken)->getJson('/api/admin/orders')
            ->assertOk()
            ->assertJsonCount(1, 'orders')
            ->assertJsonPath('summary.total_orders', 1)
            ->assertJsonPath('summary.pending_orders', 1);

        $this->withToken($adminToken)->patchJson("/api/admin/orders/{$orderId}", [
            'status' => 'shipped',
        ])->assertOk()
            ->assertJsonPath('order.status', 'shipped');

        $this->withToken($adminToken)->deleteJson("/api/admin/orders/{$orderId}")
            ->assertOk();

        $this->assertDatabaseMissing('orders', ['id' => $orderId]);
    }
}
