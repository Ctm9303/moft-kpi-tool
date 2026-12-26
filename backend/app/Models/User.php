<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory;

    protected $table = 'users';

    protected $fillable = [
        'username',
        'password_hash',
        'full_name',
        'email',
        'phone',
        'role_id',
        'status',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function getAuthPassword()
    {
        return $this->password_hash;
    }

    // Relationships
    public function role()
    {
        return $this->belongsTo(Role::class, 'role_id', 'id');
    }

    // Nếu user là KAS: Quản lý đội MER
    public function merchandisers()
    {
        return $this->hasMany(Merchandiser::class, 'kas_id');
    }

    // Nếu user là KAS: Nhận các ToVisit plans
    public function toVisitPlans()
    {
        return $this->hasMany(ToVisitPlan::class, 'kas_id');
    }

    // Nếu user là KAS: Phê duyệt audit
    public function verifiedAudits()
    {
        return $this->hasMany(Audit::class, 'verified_by');
    }

    // Nếu user là KAS/Client: Mở disputes
    public function createdDisputes()
    {
        return $this->hasMany(Dispute::class, 'created_by');
    }
}
