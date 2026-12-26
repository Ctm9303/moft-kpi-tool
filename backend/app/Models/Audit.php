<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Audit extends Model
{
    use HasFactory;

    protected $table = 'audits';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'plan_id',
        'outlet_id',
        'mer_id',
        'audit_date',
        'checkin_time',
        'checkout_time',
        'checkin_lat',
        'checkin_lng',
        'distance_meters',
        'face_match_score',
        'survey_status',
        'audio_record_url',
        'status',
        'rejection_reason',
        'revisit_required',
        'kas_review_status',
        'kas_note',
        'kas_evidence_url',
        'verified_by',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'audit_date' => 'date',
            'checkin_time' => 'datetime',
            'checkout_time' => 'datetime',
            'checkin_lat' => 'float',
            'checkin_lng' => 'float',
            'distance_meters' => 'float',
            'face_match_score' => 'float',
            'revisit_required' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    // Relationships
    public function plan()
    {
        return $this->belongsTo(ToVisitPlan::class, 'plan_id', 'id');
    }

    public function outlet()
    {
        return $this->belongsTo(Outlet::class, 'outlet_id', 'id');
    }

    public function merchandiser()
    {
        return $this->belongsTo(Merchandiser::class, 'mer_id', 'id');
    }

    public function verifier()
    {
        return $this->belongsTo(User::class, 'verified_by', 'id');
    }

    public function photos()
    {
        return $this->hasMany(AuditPhoto::class, 'audit_id', 'id');
    }

    public function results()
    {
        return $this->hasMany(AuditResult::class, 'audit_id', 'id');
    }

    public function dispute()
    {
        return $this->hasOne(Dispute::class, 'audit_id', 'id');
    }
}
