<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Dispute extends Model
{
    use HasFactory;

    protected $table = 'disputes';
    public $timestamps = false;

    protected $fillable = [
        'audit_id',
        'created_by',
        'reason',
        'evidence_photo_url',
        'status',
        'resolved_by',
        'resolution_note',
        'created_at',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    public function audit()
    {
        return $this->belongsTo(Audit::class, 'audit_id', 'id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by', 'id');
    }

    public function resolver()
    {
        return $this->belongsTo(Admin::class, 'resolved_by', 'id');
    }
}
