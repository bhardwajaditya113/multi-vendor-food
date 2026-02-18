<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class OsrmController extends Controller
{
    /**
     * Proxy route request to OSRM public server and return response
     * Expects query param: coords=lng1,lat1;lng2,lat2
     */
    public function route(Request $request)
    {
        $coords = $request->query('coords');
        if (!$coords) {
            return response()->json([
                'success' => false,
                'message' => 'coords query parameter is required'
            ], 400);
        }
        // Basic validation: coords should be lon,lat;lon,lat (simple check)
        if (!preg_match('/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?;-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/', $coords)) {
            return response()->json([
                'success' => false,
                'message' => 'coords format invalid. Expected lon,lat;lon,lat'
            ], 400);
        }

        // Rate limiting (per IP): allow 30 requests per minute by default
        $ip = $request->ip() ?: 'unknown';
        $rateKey = 'osrm_rate_' . $ip;
        $limit = 30;
        $count = Cache::get($rateKey, 0);
        if ($count >= $limit) {
            return response()->json([
                'success' => false,
                'message' => 'Rate limit exceeded for OSRM proxy'
            ], 429);
        }
        Cache::put($rateKey, $count + 1, now()->addMinutes(1));

        // Cache OSRM responses by coords for short time to reduce external calls
        $cacheKey = 'osrm_route_' . Str::slug($coords);
        $cached = Cache::get($cacheKey);
        if ($cached) {
            return response()->json([
                'success' => true,
                'cached' => true,
                'data' => $cached
            ]);
        }

        $url = "https://router.project-osrm.org/route/v1/driving/" . $coords . "?overview=full&geometries=geojson";

        try {
            $res = Http::timeout(10)->get($url);
            $json = $res->json();

            // Cache the response for 20 seconds
            Cache::put($cacheKey, $json, 20);

            return response()->json([
                'success' => true,
                'cached' => false,
                'data' => $json
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'OSRM proxy failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
