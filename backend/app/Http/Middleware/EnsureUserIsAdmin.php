<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->is_active) {
            return response()->json([
                'message' => 'Account is suspended or inactive.',
            ], 403);
        }

        if (! $user->is_admin) {
            return response()->json([
                'message' => 'Forbidden. Admin access is required.',
            ], 403);
        }

        if ($user->currentAccessToken() && ! $user->tokenCan('admin')) {
            return response()->json([
                'message' => 'Forbidden. Token lacks admin ability.',
            ], 403);
        }

        return $next($request);
    }
}
