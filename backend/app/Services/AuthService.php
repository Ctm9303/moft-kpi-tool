<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    private const MAX_FAILED_ATTEMPTS = 5;
    private const LOCK_MINUTES = 15;

    private function checkLockout(string $username): void
    {
        $lockKey = 'login_lock:' . strtolower(trim($username));
        $unlockAt = Cache::store('file')->get($lockKey);
        if ($unlockAt && now()->timestamp < (int)$unlockAt) {
            $minsLeft = max(1, (int)ceil(((int)$unlockAt - now()->timestamp) / 60));
            throw ValidationException::withMessages([
                'username' => ["Tài khoản tạm bị khóa do nhập sai mật khẩu quá " . self::MAX_FAILED_ATTEMPTS . " lần. Vui lòng thử lại sau {$minsLeft} phút."],
            ]);
        }
    }

    private function recordFailedAttempt(string $username): void
    {
        $key = 'login_fail:' . strtolower(trim($username));
        $store = Cache::store('file');
        $attempts = (int)$store->get($key, 0) + 1;
        $store->put($key, $attempts, now()->addMinutes(self::LOCK_MINUTES));
        if ($attempts >= self::MAX_FAILED_ATTEMPTS) {
            $store->put('login_lock:' . strtolower(trim($username)), now()->addMinutes(self::LOCK_MINUTES)->timestamp, now()->addMinutes(self::LOCK_MINUTES));
            ActivityLogger::log(null, 'ACCOUNT_LOCKED', 'AUTH_SECURITY', $username, "Khóa tạm thời tài khoản {$username} trong " . self::LOCK_MINUTES . " phút do nhập sai mật khẩu {$attempts} lần liên tiếp.", $username, 'SECURITY');
        }
    }

    private function clearFailedAttempts(string $username): void
    {
        $store = Cache::store('file');
        $store->forget('login_fail:' . strtolower(trim($username)));
        $store->forget('login_lock:' . strtolower(trim($username)));
    }
    /**
     * Đăng nhập Admin (Super Admin / Ops Manager)
     */
    public function loginAdmin(string $username, string $password): array
    {
        $admin = Admin::where('username', $username)->first();

        if (!$admin || !Hash::check($password, $admin->password_hash)) {
            throw ValidationException::withMessages([
                'username' => ['Tài khoản hoặc mật khẩu Quản trị không chính xác.'],
            ]);
        }

        if (!$admin->is_active) {
            throw ValidationException::withMessages([
                'username' => ['Tài khoản Quản trị này đang bị khóa.'],
            ]);
        }

        // Tạo Sanctum Token với khả năng truy cập admin
        $token = $admin->createToken('admin-token', ['role:admin'])->plainTextToken;

        return [
            'token' => $token,
            'admin' => $admin,
        ];
    }

    /**
     * Đăng nhập Người dùng Tác nghiệp (KAS, MER, Client)
     * Username: KAS_ID, MER_ID, client1, client2...
     */
    public function loginUser(string $username, string $password): array
    {
        $user = User::with('role')->where('username', $username)->first();

        if (!$user || !Hash::check($password, $user->password_hash)) {
            throw ValidationException::withMessages([
                'username' => ['Mã đăng nhập hoặc mật khẩu không chính xác.'],
            ]);
        }

        if ($user->status === 'LOCKED') {
            throw ValidationException::withMessages([
                'username' => ['Tài khoản người dùng này đã bị tạm khóa.'],
            ]);
        }

        // Cấp Sanctum Token mang scope theo role_id của user
        $roleScope = 'role:' . strtolower($user->role_id);
        $token = $user->createToken('user-token', [$roleScope])->plainTextToken;

        return [
            'token' => $token,
            'user' => $user,
        ];
    }

    /**
     * Đăng nhập Hợp nhất (Unified Login: Tự động phân luồng ADMIN, KAS, AUDITOR, CLIENT)
     */
    public function unifiedLogin(string $username, string $password): array
    {
        $this->checkLockout($username);

        // 1. Kiểm tra Admin (Super Admin / Ops Manager)
        $admin = Admin::where('username', $username)->first();
        if ($admin && Hash::check($password, $admin->password_hash)) {
            if (!$admin->is_active) {
                throw ValidationException::withMessages([
                    'username' => ['Tài khoản Quản trị này đang bị khóa.'],
                ]);
            }
            $this->clearFailedAttempts($username);
            $token = $admin->createToken('admin-token', ['role:admin'])->plainTextToken;
            ActivityLogger::log(null, 'LOGIN_SUCCESS', 'AUTH_SECURITY', $admin->username, "Đăng nhập thành công (ADMIN).", $admin->username, 'ADMIN');
            return [
                'token' => $token,
                'role' => 'ADMIN',
                'redirect' => '/admin/dashboard',
                'user' => [
                    'id' => $admin->id,
                    'username' => $admin->username,
                    'full_name' => $admin->full_name,
                    'email' => $admin->email,
                    'role' => 'ADMIN',
                ],
            ];
        }

        // 2. Kiểm tra User (KAS, AUDITOR, CLIENT)
        $user = User::with('role')->where('username', $username)->first();
        if ($user && Hash::check($password, $user->password_hash)) {
            if ($user->status === 'LOCKED') {
                throw ValidationException::withMessages([
                    'username' => ['Tài khoản người dùng này đã bị tạm khóa.'],
                ]);
            }

            $this->clearFailedAttempts($username);
            $roleCode = strtoupper($user->role_id ?? ($user->role->code ?? ''));
            $token = $user->createToken('user-token', ['role:' . strtolower($roleCode)])->plainTextToken;
            ActivityLogger::log(null, 'LOGIN_SUCCESS', 'AUTH_SECURITY', $user->username, "Đăng nhập thành công ({$roleCode}).", $user->username, $roleCode);

            // Phân quyền điều hướng:
            // - CLIENT -> /heiview/dashboard
            // - KAS -> /portal
            // - ADMIN, AUDITOR -> /admin/dashboard
            $redirect = match ($roleCode) {
                'CLIENT' => '/heiview/dashboard',
                'KAS' => '/portal',
                default => '/admin/dashboard',
            };

            return [
                'token' => $token,
                'role' => $roleCode,
                'redirect' => $redirect,
                'user' => [
                    'id' => $user->id,
                    'username' => $user->username,
                    'full_name' => $user->full_name,
                    'email' => $user->email,
                    'role' => $roleCode,
                    'role_id' => $roleCode,
                    'area_id' => $user->area_id,
                ],
            ];
        }

        $this->recordFailedAttempt($username);
        $remaining = max(0, self::MAX_FAILED_ATTEMPTS - (int)Cache::store('file')->get('login_fail:' . strtolower(trim($username)), 0));
        $msg = $remaining > 0
            ? "Tài khoản hoặc mật khẩu không chính xác. (Còn {$remaining} lần thử trước khi bị khóa tạm 15 phút)."
            : "Tài khoản đã bị khóa tạm thời " . self::LOCK_MINUTES . " phút do nhập sai quá " . self::MAX_FAILED_ATTEMPTS . " lần.";

        throw ValidationException::withMessages([
            'username' => [$msg],
        ]);
    }

    /**
     * Đăng xuất & Thu hồi token hiện tại
     */
    public function logout($authenticatable): bool
    {
        if ($authenticatable && method_exists($authenticatable, 'currentAccessToken')) {
            $authenticatable->currentAccessToken()->delete();
            return true;
        }
        return false;
    }
}
