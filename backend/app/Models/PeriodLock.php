<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PeriodLock extends Model
{
    use HasFactory;

    protected $table = 'period_locks';
    public $timestamps = false;

    protected $fillable = [
        'month_year',
        'locked_by',
        'locked_at',
        'total_executed_outlets',
        'is_synced_sql_server',
    ];

    protected function casts(): array
    {
        return [
            'month_year' => 'integer',
            'locked_at' => 'datetime',
            'total_executed_outlets' => 'integer',
            'is_synced_sql_server' => 'boolean',
        ];
    }

    public function admin()
    {
        return $this->belongsTo(Admin::class, 'locked_by', 'id');
    }
}
