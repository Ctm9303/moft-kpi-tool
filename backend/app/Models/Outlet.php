<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Outlet extends Model
{
    use HasFactory;

    protected $table = 'outlets';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'name',
        'account',
        'tier',
        'segment',
        'address',
        'ward',
        'district',
        'province',
        'area_id',
        'special_province',
        'latitude',
        'longitude',
        'is_active',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'special_province' => 'boolean',
            'is_active' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
            'created_at' => 'datetime',
        ];
    }

    // Relationships
    public function kpiTargets()
    {
        return $this->hasMany(KpiTarget::class, 'outlet_id', 'id');
    }

    public function toVisitPlans()
    {
        return $this->hasMany(ToVisitPlan::class, 'outlet_id', 'id');
    }

    public function audits()
    {
        return $this->hasMany(Audit::class, 'outlet_id', 'id');
    }

    public function coolers()
    {
        return $this->hasMany(Cooler::class, 'outlet_id', 'id');
    }
}
