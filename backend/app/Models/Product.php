<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $table = 'products';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'product_name',
        'brand',
        'group_code',
        'group_name',
        'picos_image_url',
        'default_facing',
        'is_active',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'default_facing' => 'integer',
            'is_active' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function detectedItems()
    {
        return $this->hasMany(AiDetectedItem::class, 'product_id', 'id');
    }
}
