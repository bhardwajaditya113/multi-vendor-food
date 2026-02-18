<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Menu;
use App\Models\Category;
use App\Models\Product;
use App\Models\Order;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class VendorController extends Controller
{
    /**
     * Get vendor dashboard stats
     */
    public function dashboard(Request $request)
    {
        $vendor = $request->user();
        
        $today = now()->startOfDay();
        $thisMonth = now()->startOfMonth();

        // Get order IDs where this vendor has items
        $vendorOrderIds = DB::table('order_items')
            ->where('client_id', $vendor->id)
            ->pluck('order_id')
            ->unique();

        $stats = [
            'total_orders' => Order::whereIn('id', $vendorOrderIds)->count(),
            'today_orders' => Order::whereIn('id', $vendorOrderIds)->where('created_at', '>=', $today)->count(),
            'pending_orders' => Order::whereIn('id', $vendorOrderIds)->whereIn('status', ['pending', 'confirmed'])->count(),
            'total_revenue' => DB::table('order_items')
                ->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->where('order_items.client_id', $vendor->id)
                ->where('orders.payment_status', 'paid')
                ->sum(DB::raw('order_items.qty * order_items.price')),
            'monthly_revenue' => DB::table('order_items')
                ->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->where('order_items.client_id', $vendor->id)
                ->where('orders.payment_status', 'paid')
                ->where('orders.created_at', '>=', $thisMonth)
                ->sum(DB::raw('order_items.qty * order_items.price')),
            'total_products' => Product::where('client_id', $vendor->id)->count(),
            'total_reviews' => Review::where('client_id', $vendor->id)->count(),
            'average_rating' => Review::where('client_id', $vendor->id)->avg('rating') ?? 0
        ];

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }

    /**
     * Get vendor orders
     */
    public function orders(Request $request)
    {
        $status = $request->query('status');
        $vendorId = $request->user()->id;
        
        // Get orders that contain items from this vendor
        $vendorOrderIds = DB::table('order_items')
            ->where('client_id', $vendorId)
            ->pluck('order_id')
            ->unique();

        $query = Order::whereIn('id', $vendorOrderIds)
            ->with(['orderItems' => function($q) use ($vendorId) {
                $q->where('client_id', $vendorId)->with('product');
            }, 'user']);

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $orders = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    /**
     * Get single order details
     */
    public function orderDetail(Request $request, $id)
    {
        $vendorId = $request->user()->id;
        
        // Check if vendor has items in this order
        $hasItems = DB::table('order_items')
            ->where('order_id', $id)
            ->where('client_id', $vendorId)
            ->exists();

        if (!$hasItems) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found'
            ], 404);
        }

        $order = Order::with(['orderItems' => function($q) use ($vendorId) {
            $q->where('client_id', $vendorId)->with('product');
        }, 'user'])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    /**
     * Update order status
     */
    public function updateOrderStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,confirmed,preparing,ready,on_the_way,delivered,cancelled'
        ]);

        $vendorId = $request->user()->id;
        
        // Check if vendor has items in this order
        $hasItems = DB::table('order_items')
            ->where('order_id', $id)
            ->where('client_id', $vendorId)
            ->exists();

        if (!$hasItems) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found or you do not have access'
            ], 404);
        }

        $order = Order::findOrFail($id);
        $order->update([
            'status' => $validated['status']
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order status updated',
            'data' => $order
        ]);
    }

    /**
     * Get all menu categories (global)
     */
    public function menus(Request $request)
    {
        $vendorId = $request->user()->id;
        
        // Get menus with count of vendor's products in each
        $menus = Menu::withCount(['products' => function($q) use ($vendorId) {
            $q->where('client_id', $vendorId);
        }])->get()->map(function($menu) {
            return [
                'id' => $menu->id,
                'name' => $menu->menu_name,
                'image' => $menu->image,
                'products_count' => $menu->products_count,
                'created_at' => $menu->created_at,
                'updated_at' => $menu->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $menus
        ]);
    }

    /**
     * Get all categories (for product creation)
     */
    public function categories(Request $request)
    {
        $categories = Category::all()->map(function($cat) {
            return [
                'id' => $cat->id,
                'name' => $cat->category_name,
                'image' => $cat->image,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $categories
        ]);
    }

    /**
     * Get vendor products
     */
    public function products(Request $request)
    {
        $vendorId = $request->user()->id;
        $menuId = $request->query('menu_id');
        
        $query = Product::where('client_id', $vendorId)
            ->with(['menu']);

        if ($menuId) {
            $query->where('menu_id', $menuId);
        }

        $products = $query->orderBy('created_at', 'desc')->paginate(20);

        // Transform data to include menu name
        $products->getCollection()->transform(function($product) {
            $product->menu_name = $product->menu->menu_name ?? null;
            return $product;
        });

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * Create product
     */
    public function createProduct(Request $request)
    {
        $validated = $request->validate([
            'menu_id' => 'required|exists:menus,id',
            'category_id' => 'nullable|exists:categories,id',
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'discount_price' => 'nullable|numeric|min:0',
            'qty' => 'nullable|integer|min:0',
            'size' => 'nullable|string|max:50',
            'image' => 'nullable|image|max:2048',
            'status' => 'nullable|in:0,1,active,inactive'
        ]);

        $vendorId = $request->user()->id;
        $vendor = $request->user();

        // Handle image upload
        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('products', 'public');
        }

        $product = Product::create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']) . '-' . uniqid(),
            'menu_id' => $validated['menu_id'],
            'category_id' => $validated['category_id'] ?? 1,
            'city_id' => $vendor->city_id ?? 1,
            'client_id' => $vendorId,
            'price' => $validated['price'],
            'discount_price' => $validated['discount_price'] ?? null,
            'qty' => $validated['qty'] ?? 100,
            'size' => $validated['size'] ?? 'Regular',
            'image' => $imagePath,
            'code' => 'PROD' . rand(1000, 9999),
            'status' => $validated['status'] === 'active' || $validated['status'] === '1' ? '1' : '0',
            'most_populer' => '0',
            'best_seller' => '0',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully',
            'data' => $product->load('menu')
        ], 201);
    }

    /**
     * Update product
     */
    public function updateProduct(Request $request, $id)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'menu_id' => 'sometimes|exists:menus,id',
            'price' => 'sometimes|numeric|min:0',
            'discount_price' => 'nullable|numeric|min:0',
            'qty' => 'nullable|integer|min:0',
            'size' => 'nullable|string|max:50',
            'image' => 'nullable|image|max:2048',
            'status' => 'sometimes|in:0,1,active,inactive'
        ]);

        $vendorId = $request->user()->id;
        $product = Product::where('client_id', $vendorId)->findOrFail($id);

        // Handle image upload
        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')->store('products', 'public');
        }

        // Handle status conversion
        if (isset($validated['status'])) {
            $validated['status'] = $validated['status'] === 'active' || $validated['status'] === '1' ? '1' : '0';
        }

        // Update slug if name changed
        if (isset($validated['name'])) {
            $validated['slug'] = Str::slug($validated['name']) . '-' . $product->id;
        }

        $product->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully',
            'data' => $product->load('menu')
        ]);
    }

    /**
     * Delete product
     */
    public function deleteProduct(Request $request, $id)
    {
        $vendorId = $request->user()->id;
        $product = Product::where('client_id', $vendorId)->findOrFail($id);
        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully'
        ]);
    }

    /**
     * Get vendor reviews
     */
    public function reviews(Request $request)
    {
        $vendorId = $request->user()->id;
        
        $reviews = Review::where('client_id', $vendorId)
            ->with(['user', 'product'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        // Calculate stats
        $allReviews = Review::where('client_id', $vendorId)->get();
        $stats = [
            'total' => $allReviews->count(),
            'average' => $allReviews->avg('rating') ?? 0,
            'distribution' => [
                5 => $allReviews->where('rating', 5)->count(),
                4 => $allReviews->where('rating', 4)->count(),
                3 => $allReviews->where('rating', 3)->count(),
                2 => $allReviews->where('rating', 2)->count(),
                1 => $allReviews->where('rating', 1)->count(),
            ]
        ];

        return response()->json([
            'success' => true,
            'data' => $reviews,
            'stats' => $stats
        ]);
    }

    /**
     * Get vendor profile
     */
    public function profile(Request $request)
    {
        $vendor = $request->user();

        return response()->json([
            'success' => true,
            'data' => $vendor
        ]);
    }

    /**
     * Update vendor profile
     */
    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'photo' => 'nullable|image|max:2048'
        ]);

        $vendor = $request->user();

        // Handle photo upload
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('vendors', 'public');
            $validated['photo'] = $path;
        }

        $vendor->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'data' => $vendor
        ]);
    }

    /**
     * Get revenue analytics
     */
    public function analytics(Request $request)
    {
        $vendorId = $request->user()->id;
        $days = $request->query('days', 30);
        
        $startDate = now()->subDays($days)->startOfDay();
        
        // Daily revenue for chart
        $dailyRevenue = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('order_items.client_id', $vendorId)
            ->where('orders.payment_status', 'paid')
            ->where('orders.created_at', '>=', $startDate)
            ->select(
                DB::raw('DATE(orders.created_at) as date'),
                DB::raw('SUM(order_items.qty * order_items.price) as revenue'),
                DB::raw('COUNT(DISTINCT orders.id) as orders')
            )
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        // Top selling products
        $topProducts = DB::table('order_items')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('order_items.client_id', $vendorId)
            ->where('orders.created_at', '>=', $startDate)
            ->select(
                'products.id',
                'products.name',
                'products.image',
                DB::raw('SUM(order_items.qty) as total_sold'),
                DB::raw('SUM(order_items.qty * order_items.price) as revenue')
            )
            ->groupBy('products.id', 'products.name', 'products.image')
            ->orderByDesc('total_sold')
            ->limit(5)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'daily_revenue' => $dailyRevenue,
                'top_products' => $topProducts
            ]
        ]);
    }
}
