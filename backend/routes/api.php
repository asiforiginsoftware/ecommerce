<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\CustomerAuthController;
use App\Http\Controllers\Api\OrderController;
use Illuminate\Support\Facades\Route;

// Customer authentication (self-registration & login)
Route::prefix('auth')->group(function () {
    Route::post('/register', [CustomerAuthController::class, 'register'])
        ->middleware('throttle:10,1');
    Route::post('/login', [CustomerAuthController::class, 'login'])
        ->middleware('throttle:15,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [CustomerAuthController::class, 'me']);
        Route::post('/logout', [CustomerAuthController::class, 'logout']);
    });
});

// Authenticated customer order booking & tracking
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/orders', [OrderController::class, 'store'])
        ->middleware('throttle:20,1');
    Route::get('/orders/mine', [OrderController::class, 'myOrders']);
    Route::get('/orders/track/{orderCode}', [OrderController::class, 'trackOrder']);
});

// Admin API
Route::prefix('admin')->group(function () {
    Route::post('/login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:10,1');

    Route::middleware(['auth:sanctum', 'admin'])->group(function () {
        Route::get('/me', [AdminAuthController::class, 'me']);
        Route::post('/logout', [AdminAuthController::class, 'logout']);
        Route::get('/dashboard', [AdminAuthController::class, 'dashboard']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::patch('/orders/{order}', [OrderController::class, 'updateStatus']);
        Route::delete('/orders/{order}', [OrderController::class, 'destroy']);

        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::patch('/users/{user}', [AdminUserController::class, 'update']);
        Route::post('/users/{user}/revoke-tokens', [AdminUserController::class, 'revokeTokens']);
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
    });
});
