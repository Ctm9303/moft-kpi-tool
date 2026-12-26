<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiDetectedItem extends Model
{
    use HasFactory;

    protected $table = 'ai_detected_items';
    public $timestamps = false;

    protected $fillable = [
        'photo_id',
        'product_id',
        'confidence_score',
        'bounding_box',
        'detected_facing',
        'is_oos_alert',
        'detected_at',
    ];

    protected function casts(): array
    {
        return [
            'confidence_score' => 'float',
            'bounding_box' => 'array',
            'detected_facing' => 'integer',
            'is_oos_alert' => 'boolean',
            'detected_at' => 'datetime',
        ];
    }

    public function photo()
    {
        return $this->belongsTo(AuditPhoto::class, 'photo_id', 'id');
    }

    public function product()
    {
        return $this->belongsTo(Product::class, 'product_id', 'id');
    }
}
