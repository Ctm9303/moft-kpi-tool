<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuditResult extends Model
{
    use HasFactory;

    protected $table = 'audit_results';
    public $timestamps = false;

    protected $fillable = [
        'audit_id',
        'kpi_type',
        'target_value',
        'actual_value',
        'is_passed',
        'explanation',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'target_value' => 'float',
            'actual_value' => 'float',
            'is_passed' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function audit()
    {
        return $this->belongsTo(Audit::class, 'audit_id', 'id');
    }
}
