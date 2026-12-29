<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class CustomerAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:150', Rule::unique('users', 'email')],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);

        $user = new User([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'phone' => isset($validated['phone']) ? (trim($validated['phone']) ?: null) : null,
            'password' => $validated['password'],
        ]);
        $user->role = 'customer';
        $user->is_admin = false;
        $user->is_active = true;
        $user->save();

        $token = $user->createToken(
            'customer-storefront',
            ['customer'],
            now()->addDays(14),
        )->plainTextToken;

        return response()->json([
            'message' => 'Account created successfully.',
            'token' => $token,
            'user' => $this->formatCustomer($user),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'message' => 'Your account has been suspended. Contact support.',
            ], 403);
        }

        $token = $user->createToken(
            'customer-storefront',
            ['customer'],
            now()->addDays(14),
        )->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->formatCustomer($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || ! $user->is_active) {
            return response()->json([
                'message' => 'Account is inactive.',
            ], 403);
        }

        return response()->json([
            'user' => $this->formatCustomer($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatCustomer(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role ?: ($user->is_admin ? 'admin' : 'customer'),
            'is_admin' => (bool) $user->is_admin,
        ];
    }
}
