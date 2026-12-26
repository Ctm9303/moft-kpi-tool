<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuditPhoto extends Model
{
    use HasFactory;

    protected $table = 'audit_photos';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'audit_id',
        'photo_url',
        'photo_category',
        'captured_at',
        'ai_processed',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'captured_at' => 'datetime',
            'ai_processed' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function audit()
    {
        return $this->belongsTo(Audit::class, 'audit_id', 'id');
    }

    public function detectedItems()
    {
        return $this->hasMany(AiDetectedItem::class, 'photo_id', 'id');
    }
}
