<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Cooler extends Model
{
    use HasFactory;

    protected $table = 'coolers';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'outlet_id',
        'cooler_type',
        'temperature_c',
        'decal_status',
        'purity_compliance',
        'last_inspected_at',
    ];

    protected function casts(): array
    {
        return [
            'temperature_c' => 'float',
            'purity_compliance' => 'boolean',
            'last_inspected_at' => 'datetime',
        ];
    }

    public function outlet()
    {
        return $this->belongsTo(Outlet::class, 'outlet_id', 'id');
    }
}
