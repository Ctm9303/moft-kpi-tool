<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Requests\Auth\UserLoginRequest;
use App\Http\Resources\UserResource;
use App\Services\ActivityLogger;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserAuthController extends BaseApiController
{
    protected AuthService $authService;

    public function __construct(AuthService $authService)
    {
        $this->authService = $authService;
    }

    /**
     * POST /api/v1/auth/user/login
     */
    public function login(UserLoginRequest $request): JsonResponse
    {
        $result = $this->authService->loginUser(
            $request->input('username'),
            $request->input('password')
        );

        return $this->successResponse([
            'access_token' => $result['token'],
            'token_type' => 'Bearer',
            'user' => new UserResource($result['user']),
        ], 'Đăng nhập thành công.');
    }

    /**
     * POST /api/v1/auth/login (Đăng nhập Hợp nhất: ADMIN -> Portal, CLIENT -> HeiView, KAS & AUDITOR -> Portal)
     */
    public function unifiedLogin(Request $request): JsonResponse
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ], [
            'username.required' => 'Vui lòng nhập tên tài khoản hoặc mã nhân viên.',
            'password.required' => 'Vui lòng nhập mật khẩu.',
        ]);

        $result = $this->authService->unifiedLogin(
            $request->input('username'),
            $request->input('password')
        );

        return $this->successResponse([
            'access_token' => $result['token'],
            'token_type' => 'Bearer',
            'role' => $result['role'],
            'redirect' => $result['redirect'],
            'user' => $result['user'],
        ], 'Đăng nhập hệ thống thành công.');
    }

    /**
     * GET /api/v1/auth/user/me
     */
    public function me(Request $request): JsonResponse
    {
        return $this->successResponse(
            new UserResource($request->user()->load('role')),
            'Lấy thông tin tài khoản thành công.'
        );
    }

    /**
     * POST /api/v1/auth/user/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());
        return $this->successResponse(null, 'Đăng xuất thành công.');
    }

    /**
     * POST /api/v1/auth/change-password
     * Cho phép người dùng (Admin / KAS / Auditor / Client) tự đổi mật khẩu bảo mật bằng Bcrypt
     */
    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:6|max:100|confirmed',
        ], [
            'current_password.required' => 'Vui lòng nhập mật khẩu hiện tại.',
            'new_password.required' => 'Vui lòng nhập mật khẩu mới.',
            'new_password.min' => 'Mật khẩu mới phải có ít nhất 6 ký tự.',
            'new_password.confirmed' => 'Xác nhận mật khẩu mới không khớp.',
        ]);

        $authUser = $request->user();
        if (!$authUser) {
            return $this->errorResponse('Phiên đăng nhập không hợp lệ.', 401);
        }

        $table = $authUser->getTable(); // 'admins' hoặc 'users'
        $currentHash = $authUser->password_hash ?? $authUser->password ?? '';

        if (!Hash::check($validated['current_password'], $currentHash)) {
            return $this->errorResponse('Mật khẩu hiện tại không chính xác.', 422);
        }

        if (Hash::check($validated['new_password'], $currentHash)) {
            return $this->errorResponse('Mật khẩu mới không được trùng với mật khẩu hiện tại.', 422);
        }

        DB::table($table)->where('id', $authUser->id)->update([
            'password_hash' => Hash::make($validated['new_password']),
            'updated_at' => now(),
        ]);

        ActivityLogger::log(
            $request,
            'CHANGE_PASSWORD',
            'AUTH_SECURITY',
            (string)$authUser->username,
            "Tài khoản {$authUser->username} đã đổi mật khẩu thành công (Bcrypt)."
        );

        return $this->successResponse(null, 'Đổi mật khẩu thành công! Vui lòng sử dụng mật khẩu mới cho lần đăng nhập tiếp theo.');
    }
}
