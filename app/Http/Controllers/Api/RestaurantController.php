<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;

class RestaurantController extends Controller
{
    /**
     * Get all restaurants with pagination and filters
     */
    public function index(Request $request)
    {
        $query = Client::withCount('products')
            ->where('status', 'active');

        // Search by name
        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        $restaurants = $query->paginate($request->per_page ?? 12);

        return response()->json([
            'success' => true,
            'data' => $restaurants
        ]);
    }

    /**
     * Get featured restaurants
     */
    public function featured()
    {
        $featured = Client::withCount('products')
            ->where('status', 'active')
            ->limit(8)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $featured
        ]);
    }

    /**
     * Get single restaurant with full details
     */
    public function show($id)
    {
        $restaurant = Client::with(['products'])
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $restaurant
        ]);
    }
}