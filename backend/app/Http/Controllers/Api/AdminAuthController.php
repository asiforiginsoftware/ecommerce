<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password) || ! $user->is_admin) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'This account has been suspended. Contact an administrator.',
            ], 403);
        }

        $token = $user->createToken(
            'admin-dashboard',
            ['admin'],
            now()->addDays(7),
        )->plainTextToken;

        return response()->json([
            'token' => $token,
            'admin' => $this->formatAdmin($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'admin' => $this->formatAdmin($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $activeTokens = PersonalAccessToken::query()
            ->where(function ($query) {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->count();

        return response()->json([
            'admin' => $this->formatAdmin($request->user()),
            'server' => [
                'laravel_version' => app()->version(),
                'php_version' => PHP_VERSION,
                'database_driver' => DB::connection()->getDriverName(),
                'admin_count' => User::where('is_admin', true)->count(),
                'active_tokens' => $activeTokens,
                'total_orders' => Order::count(),
                'pending_orders' => Order::where('status', 'pending')->count(),
                'total_revenue' => (int) Order::where('status', '!=', 'cancelled')->sum('total_amount'),
                'server_time' => now()->toIso8601String(),
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatAdmin(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role ?: ($user->is_admin ? 'admin' : 'employee'),
            'is_active' => (bool) $user->is_active,
        ];
    }
}
