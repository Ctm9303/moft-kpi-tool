<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ActivityLogger
{
    /**
     * Ghi nhận nhật ký thao tác hệ thống vào bảng activity_logs
     */
    public static function log(
        ?Request $request,
        string $action,
        string $module,
        ?string $targetId = null,
        ?string $description = null,
        ?string $overrideActor = null,
        ?string $overrideRole = null
    ): void {
        try {
            $user = $request?->user();
            $username = $overrideActor
                ?: ($user->username ?? $request?->input('staff_username') ?? $request?->input('actor_username') ?? 'system');
            $name = $user->full_name
                ?? $user->name
                ?? $request?->input('staff_name')
                ?? $request?->input('auditor_name')
                ?? $username;
            $role = $overrideRole
                ?: ($user->admin_level ?? $user->role_id ?? 'USER');

            DB::table('activity_logs')->insert([
                'actor_username' => substr((string)$username, 0, 100),
                'actor_name' => substr((string)$name, 0, 150),
                'actor_role' => substr(strtoupper((string)$role), 0, 30),
                'action' => substr(strtoupper($action), 0, 80),
                'module' => substr(strtoupper($module), 0, 60),
                'target_id' => $targetId ? substr($targetId, 0, 100) : null,
                'description' => $description,
                'ip_address' => $request?->ip(),
                'created_at' => now(),
            ]);
        } catch (\Throwable $e) {
            // Không làm gián đoạn nghiệp vụ chính nếu ghi log gặp lỗi
        }
    }
}
