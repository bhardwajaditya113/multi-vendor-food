<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Client;
use App\Models\Order;
use App\Models\Product;
use App\Models\Category;
use App\Models\DeliveryPartner;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    /**
     * Get admin dashboard statistics
     */
    public function dashboard()
    {
        $stats = [
            'total_users' => User::count(),
            'total_vendors' => Client::count(),
            'total_orders' => Order::count(),
            'total_revenue' => Order::where('status', 'delivered')->sum('total_amount'),
            'pending_approvals' => Client::where('status', 'pending')->count(),
            'active_products' => Product::where('status', 'active')->count(),
            'total_delivery_partners' => DeliveryPartner::count(),
            'pending_delivery_partners' => DeliveryPartner::where('status', 'pending')->count(),
            
            // Additional metrics
            'today_orders' => Order::whereDate('created_at', today())->count(),
            'today_revenue' => Order::whereDate('created_at', today())
                ->where('status', 'delivered')
                ->sum('total_amount'),
            'monthly_orders' => Order::whereMonth('created_at', now()->month)->count(),
            'monthly_revenue' => Order::whereMonth('created_at', now()->month)
                ->where('status', 'delivered')
                ->sum('total_amount'),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }

    /**
     * Get all users with pagination
     */
    public function users(Request $request)
    {
        $query = User::query();

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $users = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $users
        ]);
    }

    /**
     * Get all vendors/restaurants with pagination
     */
    public function vendors(Request $request)
    {
        $query = Client::query();

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $vendors = $query->withCount('products')
            ->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $vendors
        ]);
    }

    /**
     * Approve a vendor
     */
    public function approveVendor($id)
    {
        $vendor = Client::findOrFail($id);
        $vendor->status = 'active';
        $vendor->save();

        return response()->json([
            'success' => true,
            'message' => 'Vendor approved successfully',
            'data' => $vendor
        ]);
    }

    /**
     * Reject a vendor
     */
    public function rejectVendor($id)
    {
        $vendor = Client::findOrFail($id);
        $vendor->status = 'rejected';
        $vendor->save();

        return response()->json([
            'success' => true,
            'message' => 'Vendor rejected',
            'data' => $vendor
        ]);
    }

    /**
     * Get all orders with pagination
     */
    public function orders(Request $request)
    {
        $query = Order::with(['user', 'orderItems.product.client']);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhereHas('user', function($q) use ($search) {
                      $q->where('name', 'like', "%{$search}%");
                  });
            });
        }

        $orders = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    /**
     * Update order status (admin override)
     */
    public function updateOrderStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:pending,confirmed,preparing,ready,on_the_way,delivered,cancelled'
        ]);

        $order = Order::findOrFail($id);
        $order->status = $request->status;
        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully',
            'data' => $order
        ]);
    }

    /**
     * Get order details
     */
    public function orderDetail($id)
    {
        $order = Order::with(['user', 'orderItems.product.client'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    /**
     * Get all products with pagination
     */
    public function products(Request $request)
    {
        $query = Product::with('client');

        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $products = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * Delete a product (admin)
     */
    public function deleteProduct($id)
    {
        $product = Product::findOrFail($id);
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully'
        ]);
    }

    /**
     * Get revenue analytics
     */
    public function revenueReport(Request $request)
    {
        $period = $request->input('period', 'month'); // day, week, month, year

        $query = Order::where('status', 'delivered');

        switch ($period) {
            case 'day':
                $query->whereDate('created_at', today());
                break;
            case 'week':
                $query->whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()]);
                break;
            case 'month':
                $query->whereMonth('created_at', now()->month);
                break;
            case 'year':
                $query->whereYear('created_at', now()->year);
                break;
        }

        $revenue = [
            'total_revenue' => $query->sum('total_amount'),
            'total_orders' => $query->count(),
            'average_order_value' => $query->avg('total_amount'),
            
            // Daily breakdown for the period
            'daily_breakdown' => Order::where('status', 'delivered')
                ->select(
                    DB::raw('DATE(created_at) as date'),
                    DB::raw('COUNT(*) as orders'),
                    DB::raw('SUM(total_amount) as revenue')
                )
                ->groupBy('date')
                ->orderBy('date', 'desc')
                ->limit(30)
                ->get()
        ];

        return response()->json([
            'success' => true,
            'data' => $revenue
        ]);
    }

    /**
     * Get platform performance metrics
     */
    public function performanceMetrics()
    {
        $metrics = [
            'total_users' => User::count(),
            'active_users' => User::where('status', 'active')->count(),
            'total_vendors' => Client::count(),
            'active_vendors' => Client::where('status', 'active')->count(),
            'total_products' => Product::count(),
            'active_products' => Product::where('status', 'active')->count(),
            
            // Order metrics
            'total_orders' => Order::count(),
            'completed_orders' => Order::where('status', 'delivered')->count(),
            'cancelled_orders' => Order::where('status', 'cancelled')->count(),
            'completion_rate' => Order::count() > 0 
                ? (Order::where('status', 'delivered')->count() / Order::count()) * 100 
                : 0,
            
            // Revenue metrics
            'total_revenue' => Order::where('status', 'delivered')->sum('total_amount'),
            'average_order_value' => Order::where('status', 'delivered')->avg('total_amount'),
            
            // Growth metrics (comparing to last month)
            'user_growth' => [
                'current_month' => User::whereMonth('created_at', now()->month)->count(),
                'last_month' => User::whereMonth('created_at', now()->subMonth()->month)->count(),
            ],
            'order_growth' => [
                'current_month' => Order::whereMonth('created_at', now()->month)->count(),
                'last_month' => Order::whereMonth('created_at', now()->subMonth()->month)->count(),
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $metrics
        ]);
    }

    /**
     * Deactivate a user
     */
    public function deactivateUser($id)
    {
        $user = User::findOrFail($id);
        $user->status = 'inactive';
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'User deactivated successfully'
        ]);
    }

    /**
     * Activate a user
     */
    public function activateUser($id)
    {
        $user = User::findOrFail($id);
        $user->status = 'active';
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'User activated successfully'
        ]);
    }

    /**
     * Get all categories
     */
    public function categories(Request $request)
    {
        $query = Category::query();

        if ($request->has('search')) {
            $query->where('category_name', 'like', '%' . $request->search . '%');
        }

        $categories = $query->orderBy('created_at', 'desc')->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $categories
        ]);
    }

    /**
     * Create a new category
     */
    public function createCategory(Request $request)
    {
        $request->validate([
            'category_name' => 'required|string|max:255|unique:categories,category_name',
            'image' => 'nullable|string'
        ]);

        $category = Category::create([
            'category_name' => $request->category_name,
            'image' => $request->image ?? null
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully',
            'data' => $category
        ]);
    }

    /**
     * Update a category
     */
    public function updateCategory(Request $request, $id)
    {
        $category = Category::findOrFail($id);

        $request->validate([
            'category_name' => 'required|string|max:255|unique:categories,category_name,' . $id,
            'image' => 'nullable|string'
        ]);

        $category->update([
            'category_name' => $request->category_name,
            'image' => $request->image ?? $category->image
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully',
            'data' => $category
        ]);
    }

    /**
     * Delete a category
     */
    public function deleteCategory($id)
    {
        $category = Category::findOrFail($id);
        $category->delete();

        return response()->json([
            'success' => true,
            'message' => 'Category deleted successfully'
        ]);
    }

    /**
     * Get settings
     */
    public function getSettings()
    {
        // Return app settings - for now using static values
        // In production, these would come from a settings table
        $settings = [
            'app_name' => config('app.name', 'Food Marketplace'),
            'app_url' => config('app.url'),
            'currency' => 'INR',
            'currency_symbol' => '₹',
            'delivery_fee' => 30,
            'tax_percentage' => 5,
            'min_order_amount' => 100,
            'max_delivery_distance' => 10,
            'support_email' => 'support@foodmarketplace.com',
            'support_phone' => '+91 1234567890',
            'maintenance_mode' => false,
            'allow_new_registrations' => true,
            'require_vendor_approval' => true,
            'commission_percentage' => 15,
        ];

        return response()->json([
            'success' => true,
            'data' => $settings
        ]);
    }

    /**
     * Update settings
     */
    public function updateSettings(Request $request)
    {
        // In production, save to settings table
        // For now, just acknowledge the update
        return response()->json([
            'success' => true,
            'message' => 'Settings updated successfully',
            'data' => $request->all()
        ]);
    }

    /**
     * Get all delivery partners
     */
    public function deliveryPartners(Request $request)
    {
        $query = DeliveryPartner::query();

        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $partners = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $partners
        ]);
    }

    /**
     * Approve a delivery partner
     */
    public function approveDeliveryPartner($id)
    {
        $partner = DeliveryPartner::findOrFail($id);
        $partner->status = 'active';
        $partner->save();

        return response()->json([
            'success' => true,
            'message' => 'Delivery partner approved successfully',
            'data' => $partner
        ]);
    }

    /**
     * Reject a delivery partner
     */
    public function rejectDeliveryPartner($id)
    {
        $partner = DeliveryPartner::findOrFail($id);
        $partner->status = 'rejected';
        $partner->save();

        return response()->json([
            'success' => true,
            'message' => 'Delivery partner rejected',
            'data' => $partner
        ]);
    }
}

