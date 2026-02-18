<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Client;
use App\Models\Category;
use App\Models\City;
use App\Models\Menu;
use App\Models\Product;
use App\Models\Banner;
use App\Models\Coupon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SampleDataSeeder extends Seeder
{
    public function run(): void
    {
        // Create Cities
        $cities = [
            ['city_name' => 'New York', 'city_slug' => 'new-york'],
            ['city_name' => 'Los Angeles', 'city_slug' => 'los-angeles'],
            ['city_name' => 'Chicago', 'city_slug' => 'chicago'],
            ['city_name' => 'San Francisco', 'city_slug' => 'san-francisco'],
            ['city_name' => 'Miami', 'city_slug' => 'miami'],
        ];

        foreach ($cities as $city) {
            City::create($city);
        }

        // Create Categories
        $categories = [
            ['category_name' => 'Pizza', 'image' => 'pizza.jpg'],
            ['category_name' => 'Burger', 'image' => 'burger.jpg'],
            ['category_name' => 'Chinese', 'image' => 'chinese.jpg'],
            ['category_name' => 'Italian', 'image' => 'italian.jpg'],
            ['category_name' => 'Indian', 'image' => 'indian.jpg'],
            ['category_name' => 'Mexican', 'image' => 'mexican.jpg'],
        ];

        foreach ($categories as $category) {
            Category::create($category);
        }

        // Create Menus
        $menus = [
            ['menu_name' => 'Breakfast', 'image' => null],
            ['menu_name' => 'Lunch', 'image' => null],
            ['menu_name' => 'Dinner', 'image' => null],
            ['menu_name' => 'Appetizers', 'image' => null],
            ['menu_name' => 'Desserts', 'image' => null],
            ['menu_name' => 'Beverages', 'image' => null],
        ];

        foreach ($menus as $menu) {
            Menu::create($menu);
        }

        // Create Sample Clients (Restaurants)
        $clients = [
            [
                'name' => 'Pizza Paradise',
                'email' => 'pizza@paradise.com',
                'phone' => '1234567890',
                'address' => '123 Main St, New York',
                'password' => Hash::make('password'),
                'photo' => 'restaurant1.jpg',
                'status' => '1',
                'role' => 'client',
            ],
            [
                'name' => 'Burger House',
                'email' => 'burger@house.com',
                'phone' => '1234567891',
                'address' => '456 Oak Ave, Los Angeles',
                'password' => Hash::make('password'),
                'photo' => 'restaurant2.jpg',
                'status' => '1',
                'role' => 'client',
            ],
            [
                'name' => 'Golden Dragon',
                'email' => 'golden@dragon.com',
                'phone' => '1234567892',
                'address' => '789 Park Blvd, Chicago',
                'password' => Hash::make('password'),
                'photo' => 'restaurant3.jpg',
                'status' => '1',
                'role' => 'client',
            ],
            [
                'name' => 'Spice Garden',
                'email' => 'spice@garden.com',
                'phone' => '1234567893',
                'address' => '321 Curry Lane, San Francisco',
                'password' => Hash::make('password'),
                'photo' => 'restaurant4.jpg',
                'status' => '1',
                'role' => 'client',
            ],
            [
                'name' => 'Taco Fiesta',
                'email' => 'taco@fiesta.com',
                'phone' => '1234567894',
                'address' => '654 Beach Rd, Miami',
                'password' => Hash::make('password'),
                'photo' => 'restaurant5.jpg',
                'status' => '1',
                'role' => 'client',
            ],
        ];

        foreach ($clients as $clientData) {
            $client = Client::create($clientData);

            // Create products for each client
            $this->createProductsForClient($client);
            
            // Create coupon for some clients
            if (rand(0, 1)) {
                $this->createCouponForClient($client);
            }
        }

        // Create Banners
        $this->createBanners();

        echo "Sample data seeded successfully!\n";
        echo "Created:\n";
        echo "- " . City::count() . " cities\n";
        echo "- " . Category::count() . " categories\n";
        echo "- " . Menu::count() . " menus\n";
        echo "- " . Client::count() . " restaurants\n";
        echo "- " . Product::count() . " products\n";
        echo "- " . Coupon::count() . " coupons\n";
    }

    private function createProductsForClient($client)
    {
        $products = [
            [
                'name' => 'Special Combo',
                'slug' => 'special-combo-' . $client->id,
                'category_id' => rand(1, 6),
                'city_id' => rand(1, 5),
                'menu_id' => rand(1, 6),
                'code' => 'PROD' . rand(1000, 9999),
                'qty' => rand(50, 200),
                'price' => rand(10, 30),
                'discount_price' => rand(8, 25),
                'size' => 'Medium',
                'image' => 'product1.jpg',
                'most_populer' => rand(0, 1),
                'best_seller' => rand(0, 1),
                'status' => '1',
            ],
            [
                'name' => 'Premium Dish',
                'slug' => 'premium-dish-' . $client->id,
                'category_id' => rand(1, 6),
                'city_id' => rand(1, 5),
                'menu_id' => rand(1, 6),
                'code' => 'PROD' . rand(1000, 9999),
                'qty' => rand(50, 200),
                'price' => rand(15, 40),
                'discount_price' => rand(12, 35),
                'size' => 'Large',
                'image' => 'product2.jpg',
                'most_populer' => rand(0, 1),
                'best_seller' => rand(0, 1),
                'status' => '1',
            ],
            [
                'name' => 'Family Platter',
                'slug' => 'family-platter-' . $client->id,
                'category_id' => rand(1, 6),
                'city_id' => rand(1, 5),
                'menu_id' => rand(1, 6),
                'code' => 'PROD' . rand(1000, 9999),
                'qty' => rand(50, 200),
                'price' => rand(25, 60),
                'discount_price' => rand(20, 50),
                'size' => 'XLarge',
                'image' => 'product3.jpg',
                'most_populer' => rand(0, 1),
                'best_seller' => rand(0, 1),
                'status' => '1',
            ],
        ];

        foreach ($products as $productData) {
            $productData['client_id'] = $client->id;
            Product::create($productData);
        }
    }

    private function createCouponForClient($client)
    {
        Coupon::create([
            'coupon_name' => 'SAVE' . rand(10, 50),
            'coupon_desc' => 'Special discount for our valued customers',
            'discount' => rand(10, 50),
            'validity' => now()->addDays(30)->format('Y-m-d'),
            'client_id' => $client->id,
            'status' => '1',
        ]);
    }

    private function createBanners()
    {
        $banners = [
            [
                'url' => '#',
                'image' => 'banner1.jpg',
            ],
            [
                'url' => '#',
                'image' => 'banner2.jpg',
            ],
            [
                'url' => '#',
                'image' => 'banner3.jpg',
            ],
        ];

        foreach ($banners as $banner) {
            Banner::create($banner);
        }
    }
}
