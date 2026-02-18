<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    /**
     * Get all orders for authenticated user
     */
    public function index(Request $request)
    {
        $orders = Order::where('user_id', $request->user()->id)
            ->with(['OrderItems.product', 'user', 'deliveryPartner'])
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    /**
     * Create a new order
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'delivery_address' => 'required|string',
            'city' => 'nullable|string',
            'state' => 'nullable|string',
            'zip_code' => 'nullable|string',
            'phone' => 'required|string',
            'delivery_instructions' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.price' => 'nullable|numeric',
            'payment_method' => 'required|in:cash,card,wallet,razorpay',
            'coupon_code' => 'nullable|string',
            'notes' => 'nullable|string'
        ]);

        DB::beginTransaction();
        try {
            // Calculate total and get client_id from first product
            $subtotal = 0;
            $items = [];
            $clientId = null;
            
            foreach ($validated['items'] as $item) {
                $product = Product::findOrFail($item['product_id']);
                
                // Get client_id from the product's vendor
                if (!$clientId && $product->client_id) {
                    $clientId = $product->client_id;
                }
                
                $price = $item['price'] ?? $product->price;
                $itemTotal = $price * $item['quantity'];
                $subtotal += $itemTotal;
                
                $items[] = [
                    'product_id' => $product->id,
                    'client_id' => $product->client_id,
                    'qty' => $item['quantity'],
                    'price' => $price,
                ];
            }

            // Apply coupon if provided
            $discount = 0;
            if (isset($validated['coupon_code'])) {
                // Add coupon logic here
            }

            $deliveryFee = 5; // Fixed delivery fee (matching frontend)
            $total = $subtotal + $deliveryFee - $discount;

            // Build full address
            $fullAddress = $validated['delivery_address'];
            if (!empty($validated['city'])) {
                $fullAddress .= ', ' . $validated['city'];
            }
            if (!empty($validated['state'])) {
                $fullAddress .= ', ' . $validated['state'];
            }
            if (!empty($validated['zip_code'])) {
                $fullAddress .= ' ' . $validated['zip_code'];
            }

            // Create order
            $order = Order::create([
                'user_id' => $request->user()->id,
                'name' => $request->user()->name,
                'email' => $request->user()->email,
                'phone' => $validated['phone'],
                'address' => $fullAddress,
                'payment_method' => $validated['payment_method'],
                'payment_type' => $validated['payment_method'] === 'razorpay' ? 'online' : 'cod',
                'currency' => 'INR',
                'amount' => $subtotal,
                'total_amount' => $total,
                'order_number' => 'ORD-' . time() . '-' . rand(1000, 9999),
                'invoice_no' => 'INV-' . date('Ymd') . '-' . rand(1000, 9999),
                'order_date' => now(),
                'order_month' => date('F'),
                'order_year' => date('Y'),
                'status' => 'pending',
                'payment_status' => 'pending',
            ]);

            // Create order items
            foreach ($items as $item) {
                OrderItem::create(array_merge($item, ['order_id' => $order->id]));
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Order placed successfully',
                'data' => $order->load(['OrderItems.product', 'user'])
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to create order: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get single order details
     */
    public function show(Request $request, $id)
    {
        $order = Order::where('user_id', $request->user()->id)
            ->with(['OrderItems.product', 'user'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    /**
     * Cancel an order
     */
    public function cancel(Request $request, $id)
    {
        $order = Order::where('user_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        if (in_array($order->status, ['delivered', 'cancelled'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot cancel this order'
            ], 400);
        }

        $order->update([
            'status' => 'cancelled',
            'cancelled_at' => now()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order cancelled successfully',
            'data' => $order
        ]);
    }

    /**
     * Track order status
     */
    public function track($id)
    {
        $order = Order::with(['OrderItems.product', 'user'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => [
                'order' => $order,
                'timeline' => [
                    ['status' => 'pending', 'label' => 'Order Placed', 'completed' => true],
                    ['status' => 'confirmed', 'label' => 'Restaurant Confirmed', 'completed' => in_array($order->status, ['confirmed', 'preparing', 'ready', 'on_the_way', 'delivered'])],
                    ['status' => 'preparing', 'label' => 'Preparing Food', 'completed' => in_array($order->status, ['preparing', 'ready', 'on_the_way', 'delivered'])],
                    ['status' => 'ready', 'label' => 'Ready for Pickup', 'completed' => in_array($order->status, ['ready', 'on_the_way', 'delivered'])],
                    ['status' => 'on_the_way', 'label' => 'Out for Delivery', 'completed' => in_array($order->status, ['on_the_way', 'delivered'])],
                    ['status' => 'delivered', 'label' => 'Delivered', 'completed' => $order->status === 'delivered']
                ]
            ]
        ]);
    }

    /**
     * Public track by token (shareable link)
     */
    public function trackByToken($token)
    {
        $order = Order::with(['OrderItems.product', 'user', 'deliveryPartner'])
            ->where('tracking_token', $token)
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => [
                'order' => $order,
                'timeline' => [
                    ['status' => 'pending', 'label' => 'Order Placed', 'completed' => true],
                    ['status' => 'confirmed', 'label' => 'Restaurant Confirmed', 'completed' => in_array($order->status, ['confirmed', 'preparing', 'ready', 'on_the_way', 'delivered'])],
                    ['status' => 'preparing', 'label' => 'Preparing Food', 'completed' => in_array($order->status, ['preparing', 'ready', 'on_the_way', 'delivered'])],
                    ['status' => 'ready', 'label' => 'Ready for Pickup', 'completed' => in_array($order->status, ['ready', 'on_the_way', 'delivered'])],
                    ['status' => 'on_the_way', 'label' => 'Out for Delivery', 'completed' => in_array($order->status, ['on_the_way', 'delivered'])],
                    ['status' => 'delivered', 'label' => 'Delivered', 'completed' => $order->status === 'delivered']
                ]
            ]
        ]);
    }
}
