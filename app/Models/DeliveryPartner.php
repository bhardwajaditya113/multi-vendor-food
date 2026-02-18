<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class DeliveryPartner extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    protected $guard = 'delivery';
    protected $guarded = [];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_available' => 'boolean',
            'current_lat' => 'decimal:8',
            'current_lng' => 'decimal:8',
        ];
    }

    /**
     * Get assigned orders
     */
    public function orders()
    {
        return $this->hasMany(Order::class, 'delivery_partner_id');
    }
}
