<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::query()
            ->withCount([
                'tokens as active_tokens_count' => function ($query) {
                    $query->whereNull('expires_at')
                        ->orWhere('expires_at', '>', now());
                },
            ])
            ->orderByDesc('is_admin')
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => $this->formatUser($user));

        return response()->json([
            'users' => $users,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:150', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:8', 'max:128'],
            'role' => ['required', Rule::in(['admin', 'employee', 'customer'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $user = new User([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => $validated['password'],
        ]);
        $user->role = $validated['role'];
        $user->is_admin = $validated['role'] === 'admin';
        $user->is_active = array_key_exists('is_active', $validated) ? (bool) $validated['is_active'] : true;
        $user->email_verified_at = now();
        $user->save();

        $user->active_tokens_count = 0;

        return response()->json([
            'message' => ucfirst($user->role).' account created.',
            'user' => $this->formatUser($user),
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            'role' => ['sometimes', Rule::in(['admin', 'employee', 'customer'])],
            'is_active' => ['sometimes', 'boolean'],
            'password' => ['nullable', 'string', 'min:8', 'max:128'],
        ]);

        $actor = $request->user();
        $isSelf = $actor && $actor->id === $user->id;

        if ($isSelf && array_key_exists('role', $validated) && $validated['role'] !== 'admin') {
            return response()->json([
                'message' => 'You cannot remove your own admin role.',
            ], 422);
        }

        if ($isSelf && array_key_exists('is_active', $validated) && ! $validated['is_active']) {
            return response()->json([
                'message' => 'You cannot suspend your own account.',
            ], 422);
        }

        $shouldRevokeTokens = false;

        if (array_key_exists('name', $validated)) {
            $user->name = trim($validated['name']);
        }

        if (array_key_exists('role', $validated)) {
            if ($user->role === 'admin' && $validated['role'] !== 'admin') {
                $shouldRevokeTokens = true;
            }
            $user->role = $validated['role'];
            $user->is_admin = $validated['role'] === 'admin';
        }

        if (array_key_exists('is_active', $validated)) {
            $user->is_active = (bool) $validated['is_active'];
            if (! $user->is_active) {
                $shouldRevokeTokens = true;
            }
        }

        if (! empty($validated['password'])) {
            $user->password = $validated['password'];
            $shouldRevokeTokens = ! $isSelf;
        }

        $user->save();

        if ($shouldRevokeTokens) {
            $user->tokens()->delete();
        }

        $user->loadCount([
            'tokens as active_tokens_count' => function ($query) {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            },
        ]);

        return response()->json([
            'message' => 'Account access updated.',
            'user' => $this->formatUser($user),
        ]);
    }

    public function revokeTokens(User $user): JsonResponse
    {
        $count = $user->tokens()->delete();

        return response()->json([
            'message' => "Revoked {$count} active session".($count === 1 ? '' : 's').'.',
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($request->user() && $request->user()->id === $user->id) {
            return response()->json([
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'Account deleted.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role ?: ($user->is_admin ? 'admin' : 'employee'),
            'is_admin' => (bool) $user->is_admin,
            'is_active' => (bool) $user->is_active,
            'active_tokens_count' => (int) ($user->active_tokens_count ?? 0),
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }
}
