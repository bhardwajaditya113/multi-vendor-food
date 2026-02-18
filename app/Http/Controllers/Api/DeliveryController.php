<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeliveryPartner;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class DeliveryController extends Controller
{
    /**
     * Register a new delivery partner
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:delivery_partners',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'required|string|max:20',
            'address' => 'nullable|string',
            'vehicle_type' => 'required|in:bicycle,bike,scooter,car',
            'vehicle_number' => 'nullable|string|max:20',
        ]);

        $partner = DeliveryPartner::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'phone' => $validated['phone'],
            'address' => $validated['address'] ?? null,
            'vehicle_type' => $validated['vehicle_type'],
            'vehicle_number' => $validated['vehicle_number'] ?? null,
            'status' => 'pending',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Registration successful. Your application is pending approval.',
            'partner' => $partner
        ], 201);
    }

    /**
     * Login delivery partner
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $partner = DeliveryPartner::where('email', $request->email)->first();

        if (!$partner || !Hash::check($request->password, $partner->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($partner->status !== 'active') {
            return response()->json([
                'success' => false,
                'message' => 'Your account is ' . $partner->status . '. Please wait for approval or contact support.'
            ], 403);
        }

        $token = $partner->createToken('delivery-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'user' => $partner,
            'token' => $token,
            'role' => 'delivery'
        ]);
    }

    /**
     * Get delivery partner dashboard
     */
    public function dashboard(Request $request)
    {
        $partner = $request->user();
        
        $todayOrders = Order::where('delivery_partner_id', $partner->id)
            ->whereDate('created_at', today())
            ->count();
            
        $todayEarnings = Order::where('delivery_partner_id', $partner->id)
            ->whereDate('created_at', today())
            ->where('status', 'delivered')
            ->count() * 30; // ₹30 per delivery
            
        $pendingDeliveries = Order::where('delivery_partner_id', $partner->id)
            ->whereIn('status', ['on_the_way'])
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'partner' => $partner,
                'today_orders' => $todayOrders,
                'today_earnings' => $todayEarnings,
                'pending_deliveries' => $pendingDeliveries,
                'total_deliveries' => $partner->total_deliveries,
                'rating' => $partner->rating,
                'total_earnings' => $partner->earnings,
            ]
        ]);
    }

    /**
     * Get available orders for pickup
     */
    public function availableOrders(Request $request)
    {
        $orders = Order::with(['user', 'orderItems.product.client'])
            ->where('status', 'ready')
            ->whereNull('delivery_partner_id')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    /**
     * Get my assigned orders
     */
    public function myOrders(Request $request)
    {
        $partner = $request->user();
        
        $orders = Order::with(['user', 'orderItems.product.client'])
            ->where('delivery_partner_id', $partner->id)
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    /**
     * Accept an order for delivery
     */
    public function acceptOrder(Request $request, $orderId)
    {
        $partner = $request->user();
        
        $order = Order::where('id', $orderId)
            ->where('status', 'ready')
            ->whereNull('delivery_partner_id')
            ->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not available for pickup'
            ], 400);
        }

        $order->update([
            'delivery_partner_id' => $partner->id,
            'status' => 'on_the_way'
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order accepted for delivery',
            'data' => $order
        ]);
    }

    /**
     * Mark order as delivered
     */
    public function deliverOrder(Request $request, $orderId)
    {
        $partner = $request->user();
        
        $order = Order::where('id', $orderId)
            ->where('delivery_partner_id', $partner->id)
            ->where('status', 'on_the_way')
            ->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found or already delivered'
            ], 400);
        }

        $order->update([
            'status' => 'delivered',
            'delivered_date' => now()
        ]);

        // Update partner stats
        $partner->increment('total_deliveries');
        $partner->increment('earnings', 30); // ₹30 per delivery

        return response()->json([
            'success' => true,
            'message' => 'Order marked as delivered',
            'data' => $order
        ]);
    }

    /**
     * Update availability status
     */
    public function updateAvailability(Request $request)
    {
        $partner = $request->user();
        
        $partner->update([
            'is_available' => !$partner->is_available
        ]);

        return response()->json([
            'success' => true,
            'message' => $partner->is_available ? 'You are now available' : 'You are now offline',
            'is_available' => $partner->is_available
        ]);
    }

    /**
     * Update location
     */
    public function updateLocation(Request $request)
    {
        $request->validate([
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);

        $partner = $request->user();
        
        $partner->update([
            'current_lat' => $request->lat,
            'current_lng' => $request->lng
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Location updated'
        ]);
    }

    /**
     * Get delivery partner location for public tracking
     */
    public function getLocation($id)
    {
        $partner = DeliveryPartner::find($id);

        if (!$partner) {
            return response()->json([
                'success' => false,
                'message' => 'Delivery partner not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $partner->id,
                'name' => $partner->name,
                'phone' => $partner->phone,
                'vehicle_type' => $partner->vehicle_type,
                'vehicle_number' => $partner->vehicle_number,
                'rating' => $partner->rating,
                'current_lat' => $partner->current_lat,
                'current_lng' => $partner->current_lng,
            ]
        ]);
    }
}
