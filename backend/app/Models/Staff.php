<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Crypt;

class Staff extends Model
{
    use HasFactory;

    protected $table = 'staffs';

    protected $hidden = [
        'password',
    ];

    protected $fillable = [
        'staff_code',
        'full_name',
        'cmnd',
        'phone',
        'address',
        'is_working',
        'work_hours_per_week',
        'birth_date',
        'start_date',
        'end_date',
        'staff_type',
        'role_code',
        'username',
        'email',
        'is_admin',
        'account_status',
        'password',
        'position_title',
        'teamlead',
    ];

    protected $casts = [
        'is_working' => 'boolean',
        'is_admin' => 'boolean',
        'account_status' => 'boolean',
        'work_hours_per_week' => 'integer',
        'birth_date' => 'date',
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    /**
     * Mã hóa AES-256-CBC cho CMND/CCCD/Passport trước khi lưu MySQL
     */
    public function setCmndAttribute($value): void
    {
        if ($value === null || trim((string)$value) === '') {
            $this->attributes['cmnd'] = null;
            return;
        }
        $clean = trim((string)$value);
        try {
            // Tránh mã hóa chồng 2 lần nếu chuỗi đã được mã hóa sẵn
            Crypt::decryptString($clean);
            $this->attributes['cmnd'] = $clean;
        } catch (\Throwable $e) {
            $this->attributes['cmnd'] = Crypt::encryptString($clean);
        }
    }

    /**
     * Giải mã tự động CMND/CCCD khi đọc ra (tương thích ngược dữ liệu cũ chưa mã hóa)
     */
    public function getCmndAttribute($value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        try {
            return Crypt::decryptString($value);
        } catch (\Throwable $e) {
            return $value;
        }
    }
}
