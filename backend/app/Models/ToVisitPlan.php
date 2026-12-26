<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ToVisitPlan extends Model
{
    use HasFactory;

    protected $table = 'tovisit_plans';
    public $timestamps = false;

    protected $fillable = [
        'month_year',
        'outlet_id',
        'kas_id',
        'mer_id',
        'priority',
        'tovisit_type',
        'selection_reason',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'month_year' => 'integer',
            'tovisit_type' => 'integer', // 1: Chính thức, 2: Dự phòng
            'created_at' => 'datetime',
        ];
    }

    public function outlet()
    {
        return $this->belongsTo(Outlet::class, 'outlet_id', 'id');
    }

    public function kas()
    {
        return $this->belongsTo(User::class, 'kas_id', 'id');
    }

    public function merchandiser()
    {
        return $this->belongsTo(Merchandiser::class, 'mer_id', 'id');
    }

    public function audit()
    {
        return $this->hasOne(Audit::class, 'plan_id', 'id');
    }
}
