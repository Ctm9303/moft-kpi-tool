<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Merchandiser extends Model
{
    use HasFactory;

    protected $table = 'merchandisers';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'full_name',
        'phone',
        'area_id',
        'kas_id',
        'status',
        'created_at',
    ];

    public function kas()
    {
        return $this->belongsTo(User::class, 'kas_id', 'id');
    }

    public function toVisitPlans()
    {
        return $this->hasMany(ToVisitPlan::class, 'mer_id', 'id');
    }

    public function audits()
    {
        return $this->hasMany(Audit::class, 'mer_id', 'id');
    }
}
