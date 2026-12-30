<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_register_book_track_and_cannot_access_admin(): void
    {
        $reg = $this->postJson('/api/auth/register', [
            'name' => 'Priya Nair',
            'email' => 'priya@example.com',
            'phone' => '9123456789',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ])->assertStatus(201)
            ->assertJsonPath('user.role', 'customer')
            ->assertJsonPath('user.is_admin', false);

        $token = $reg->json('token');

        // Customer must NOT access admin endpoints
        $this->withToken($token)->getJson('/api/admin/dashboard')->assertStatus(403);
        $this->withToken($token)->getJson('/api/admin/orders')->assertStatus(403);

        // Customer books an order
        $orderRes = $this->withToken($token)->postJson('/api/orders', [
            'customer_address' => 'Andheri West, Mumbai',
            'items' => [
                ['name' => 'Digital Camera', 'price' => 14999, 'quantity' => 1],
            ],
        ])->assertStatus(201);

        $orderCode = $orderRes->json('order.order_code');
        $this->assertMatchesRegularExpression('/^mumbai[0-9]{6}$/', $orderCode);

        // Customer sees own order and tracks it
        $this->withToken($token)->getJson('/api/orders/mine')
            ->assertOk()
            ->assertJsonCount(1, 'orders')
            ->assertJsonPath('orders.0.order_code', $orderCode);

        $this->withToken($token)->getJson("/api/orders/track/{$orderCode}")
            ->assertOk()
            ->assertJsonPath('order.status', 'pending');

        // A second customer must NOT be able to view Priya's order
        $other = $this->postJson('/api/auth/register', [
            'name' => 'Kabir Mehta',
            'email' => 'kabir@example.com',
            'password' => 'OtherPass123!',
            'password_confirmation' => 'OtherPass123!',
        ])->assertStatus(201);

        $otherToken = $other->json('token');
        $this->app['auth']->forgetGuards();
        $this->withToken($otherToken)->getJson('/api/orders/mine')
            ->assertOk()
            ->assertJsonCount(0, 'orders');

        $this->withToken($otherToken)->getJson("/api/orders/track/{$orderCode}")
            ->assertStatus(404);

        // Logout invalidates token
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertStatus(401);
    }
}
