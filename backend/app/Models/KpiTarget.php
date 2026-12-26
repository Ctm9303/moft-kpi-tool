<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KpiTarget extends Model
{
    use HasFactory;

    protected $table = 'kpi_targets';
    public $timestamps = false;

    protected $fillable = [
        'month_year',
        'outlet_id',
        'target_nnd_skus',
        'target_planogram_facings',
        'target_fair_share_pct',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'month_year' => 'integer',
            'target_nnd_skus' => 'integer',
            'target_planogram_facings' => 'integer',
            'target_fair_share_pct' => 'float',
            'created_at' => 'datetime',
        ];
    }

    public function outlet()
    {
        return $this->belongsTo(Outlet::class, 'outlet_id', 'id');
    }
}
