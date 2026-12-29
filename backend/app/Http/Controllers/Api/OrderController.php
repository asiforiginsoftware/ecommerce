<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    private const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user || ! $user->is_active) {
            return response()->json([
                'message' => 'Please sign in with an active account to place an order.',
            ], 403);
        }

        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:100'],
            'customer_phone' => ['nullable', 'string', 'max:20'],
            'customer_address' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.name' => ['required', 'string', 'max:120'],
            'items.*.price' => ['required', 'numeric', 'min:0', 'max:10000000'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $normalizedItems = [];
        $itemCount = 0;
        $totalAmount = 0;

        foreach ($validated['items'] as $item) {
            $price = (int) round($item['price']);
            $quantity = (int) $item['quantity'];
            $subtotal = $price * $quantity;

            $normalizedItems[] = [
                'name' => trim($item['name']),
                'price' => $price,
                'quantity' => $quantity,
                'subtotal' => $subtotal,
            ];

            $itemCount += $quantity;
            $totalAmount += $subtotal;
        }

        $order = Order::create([
            'user_id' => $user->id,
            'order_code' => $this->generateUniqueOrderCode(),
            'customer_name' => $this->nullableTrim($validated['customer_name'] ?? null) ?? $user->name,
            'customer_phone' => $this->nullableTrim($validated['customer_phone'] ?? null) ?? $user->phone,
            'customer_address' => $this->nullableTrim($validated['customer_address'] ?? null),
            'items' => $normalizedItems,
            'item_count' => $itemCount,
            'total_amount' => $totalAmount,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Order placed successfully.',
            'order' => $this->formatOrder($order),
        ], 201);
    }

    public function myOrders(Request $request): JsonResponse
    {
        $user = $request->user();
        $codeQuery = $this->nullableTrim($request->query('code'));

        $query = Order::query()
            ->where('user_id', $user->id)
            ->latest('id');

        if ($codeQuery !== null) {
            $query->where('order_code', strtolower($codeQuery));
        }

        $orders = $query->get()->map(fn (Order $order) => $this->formatOrder($order));

        return response()->json([
            'orders' => $orders,
        ]);
    }

    public function trackOrder(Request $request, string $orderCode): JsonResponse
    {
        $user = $request->user();
        $order = Order::query()
            ->where('user_id', $user->id)
            ->where('order_code', strtolower(trim($orderCode)))
            ->first();

        if (! $order) {
            return response()->json([
                'message' => 'Order not found for your account.',
            ], 404);
        }

        return response()->json([
            'order' => $this->formatOrder($order),
        ]);
    }

    public function index(): JsonResponse
    {
        $orders = Order::query()
            ->latest('id')
            ->get()
            ->map(fn (Order $order) => $this->formatOrder($order));

        return response()->json([
            'orders' => $orders,
            'summary' => [
                'total_orders' => $orders->count(),
                'pending_orders' => $orders->where('status', 'pending')->count(),
                'delivered_orders' => $orders->where('status', 'delivered')->count(),
                'total_revenue' => $orders
                    ->where('status', '!=', 'cancelled')
                    ->sum('total_amount'),
            ],
        ]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
        ]);

        $order->status = $validated['status'];
        $order->save();

        return response()->json([
            'message' => "Order {$order->order_code} marked as {$order->status}.",
            'order' => $this->formatOrder($order),
        ]);
    }

    public function destroy(Order $order): JsonResponse
    {
        $code = $order->order_code;
        $order->delete();

        return response()->json([
            'message' => "Order {$code} deleted.",
        ]);
    }

    private function nullableTrim(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }

    private function generateUniqueOrderCode(): string
    {
        do {
            $code = 'mumbai'.random_int(100000, 999999);
        } while (Order::where('order_code', $code)->exists());

        return $code;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatOrder(Order $order): array
    {
        return [
            'id' => $order->id,
            'user_id' => $order->user_id,
            'order_code' => $order->order_code,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'customer_address' => $order->customer_address,
            'items' => $order->items,
            'item_count' => $order->item_count,
            'total_amount' => $order->total_amount,
            'status' => $order->status,
            'created_at' => $order->created_at?->toIso8601String(),
            'updated_at' => $order->updated_at?->toIso8601String(),
        ];
    }
}
