<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\RestaurantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\VendorController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\DeliveryController;
use App\Http\Controllers\Api\OsrmController;

// ===== AUTHENTICATION ROUTES =====
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/vendor/register', [AuthController::class, 'vendorRegister']);
Route::post('/delivery/register', [DeliveryController::class, 'register']);
Route::post('/delivery/login', [DeliveryController::class, 'login']);

// ===== PUBLIC ROUTES =====
Route::prefix('restaurants')->group(function () {
    Route::get('/', [RestaurantController::class, 'index']);
    Route::get('/featured', [RestaurantController::class, 'featured']);
    Route::get('/{id}', [RestaurantController::class, 'show']);
});

// Order tracking (public with order ID)
Route::get('/orders/{id}/track', [OrderController::class, 'track']);

// Public tracking by token (shareable link)
Route::get('/public/track/{token}', [OrderController::class, 'trackByToken']);

// Delivery partner tracking (public - get partner location)
Route::get('/delivery-partners/{id}/location', [DeliveryController::class, 'getLocation']);

// OSRM route proxy
Route::get('/osrm/route', [OsrmController::class, 'route']);

// ===== PROTECTED USER ROUTES =====
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    
    // User Dashboard
    Route::get('/user/dashboard', [UserController::class, 'dashboard']);
    
    // Orders
    Route::prefix('orders')->group(function () {
        Route::get('/', [OrderController::class, 'index']);
        Route::post('/', [OrderController::class, 'store']);
        Route::get('/{id}', [OrderController::class, 'show']);
        Route::post('/{id}/cancel', [OrderController::class, 'cancel']);
    });
    
    // Wishlist
    Route::prefix('wishlist')->group(function () {
        Route::get('/', [UserController::class, 'wishlist']);
        Route::post('/', [UserController::class, 'addToWishlist']);
        Route::delete('/{id}', [UserController::class, 'removeFromWishlist']);
    });
    
    // Reviews
    Route::prefix('reviews')->group(function () {
        Route::get('/', [UserController::class, 'reviews']);
        Route::post('/', [UserController::class, 'createReview']);
    });
});

// ===== VENDOR/RESTAURANT ROUTES =====
Route::middleware('auth:sanctum')->prefix('vendor')->group(function () {
    
    // Dashboard
    Route::get('/dashboard', [VendorController::class, 'dashboard']);
    
    // Profile
    Route::get('/profile', [VendorController::class, 'profile']);
    Route::post('/profile', [VendorController::class, 'updateProfile']);
    
    // Orders Management
    Route::prefix('orders')->group(function () {
        Route::get('/', [VendorController::class, 'orders']);
        Route::get('/{id}', [VendorController::class, 'orderDetail']);
        Route::put('/{id}/status', [VendorController::class, 'updateOrderStatus']);
    });
    
    // Categories (for product creation)
    Route::get('/categories', [VendorController::class, 'categories']);
    
    // Menu Management (global menus)
    Route::prefix('menus')->group(function () {
        Route::get('/', [VendorController::class, 'menus']);
        Route::post('/', [VendorController::class, 'createMenu']);
        Route::put('/{id}', [VendorController::class, 'updateMenu']);
        Route::delete('/{id}', [VendorController::class, 'deleteMenu']);
    });
    
    // Product Management
    Route::prefix('products')->group(function () {
        Route::get('/', [VendorController::class, 'products']);
        Route::post('/', [VendorController::class, 'createProduct']);
        Route::put('/{id}', [VendorController::class, 'updateProduct']);
        Route::delete('/{id}', [VendorController::class, 'deleteProduct']);
    });
    
    // Reviews
    Route::get('/reviews', [VendorController::class, 'reviews']);
    
    // Analytics
    Route::get('/analytics', [VendorController::class, 'analytics']);
});

// ===== ADMIN ROUTES =====
Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
    
    // Dashboard
    Route::get('/dashboard', [AdminController::class, 'dashboard']);
    
    // User Management
    Route::prefix('users')->group(function () {
        Route::get('/', [AdminController::class, 'users']);
        Route::post('/{id}/deactivate', [AdminController::class, 'deactivateUser']);
        Route::post('/{id}/activate', [AdminController::class, 'activateUser']);
    });
    
    // Vendor Management
    Route::prefix('vendors')->group(function () {
        Route::get('/', [AdminController::class, 'vendors']);
        Route::post('/{id}/approve', [AdminController::class, 'approveVendor']);
        Route::post('/{id}/reject', [AdminController::class, 'rejectVendor']);
    });
    
    // Delivery Partner Management
    Route::prefix('delivery-partners')->group(function () {
        Route::get('/', [AdminController::class, 'deliveryPartners']);
        Route::post('/{id}/approve', [AdminController::class, 'approveDeliveryPartner']);
        Route::post('/{id}/reject', [AdminController::class, 'rejectDeliveryPartner']);
    });
    
    // Order Management
    Route::prefix('orders')->group(function () {
        Route::get('/', [AdminController::class, 'orders']);
        Route::get('/{id}', [AdminController::class, 'orderDetail']);
        Route::put('/{id}/status', [AdminController::class, 'updateOrderStatus']);
    });
    
    // Product Management
    Route::prefix('products')->group(function () {
        Route::get('/', [AdminController::class, 'products']);
        Route::delete('/{id}', [AdminController::class, 'deleteProduct']);
    });
    
    // Category Management
    Route::prefix('categories')->group(function () {
        Route::get('/', [AdminController::class, 'categories']);
        Route::post('/', [AdminController::class, 'createCategory']);
        Route::put('/{id}', [AdminController::class, 'updateCategory']);
        Route::delete('/{id}', [AdminController::class, 'deleteCategory']);
    });
    
    // Settings
    Route::get('/settings', [AdminController::class, 'getSettings']);
    Route::put('/settings', [AdminController::class, 'updateSettings']);
    
    // Reports & Analytics
    Route::get('/reports/revenue', [AdminController::class, 'revenueReport']);
    Route::get('/reports/performance', [AdminController::class, 'performanceMetrics']);
});

// ===== PAYMENT ROUTES =====
// Public route for Razorpay config
Route::get('/payment/config', [PaymentController::class, 'getConfig']);

// Webhook (no auth required, verified by signature)
Route::post('/payment/webhook', [PaymentController::class, 'webhook']);

// Protected payment routes
Route::middleware('auth:sanctum')->prefix('payment')->group(function () {
    Route::post('/create-order', [PaymentController::class, 'createOrder']);
    Route::post('/verify', [PaymentController::class, 'verifyPayment']);
});

// ===== DELIVERY PARTNER ROUTES =====
Route::middleware('auth:sanctum')->prefix('delivery')->group(function () {
    
    // Dashboard
    Route::get('/dashboard', [DeliveryController::class, 'dashboard']);
    
    // Orders
    Route::get('/available-orders', [DeliveryController::class, 'availableOrders']);
    Route::get('/my-orders', [DeliveryController::class, 'myOrders']);
    Route::post('/orders/{id}/accept', [DeliveryController::class, 'acceptOrder']);
    Route::post('/orders/{id}/deliver', [DeliveryController::class, 'deliverOrder']);
    
    // Status
    Route::post('/toggle-availability', [DeliveryController::class, 'updateAvailability']);
    Route::post('/update-location', [DeliveryController::class, 'updateLocation']);
});
