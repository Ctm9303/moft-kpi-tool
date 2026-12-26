<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Requests\Auth\AdminLoginRequest;
use App\Http\Resources\AdminResource;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuthController extends BaseApiController
{
    protected AuthService $authService;

    public function __construct(AuthService $authService)
    {
        $this->authService = $authService;
    }

    /**
     * POST /api/v1/auth/admin/login
     */
    public function login(AdminLoginRequest $request): JsonResponse
    {
        $result = $this->authService->loginAdmin(
            $request->input('username'),
            $request->input('password')
        );

        return $this->successResponse([
            'access_token' => $result['token'],
            'token_type' => 'Bearer',
            'admin' => new AdminResource($result['admin']),
        ], 'Đăng nhập Quản trị viên thành công.');
    }

    /**
     * GET /api/v1/auth/admin/me
     */
    public function me(Request $request): JsonResponse
    {
        return $this->successResponse(
            new AdminResource($request->user()),
            'Lấy thông tin tài khoản Quản trị thành công.'
        );
    }

    /**
     * POST /api/v1/auth/admin/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());
        return $this->successResponse(null, 'Đăng xuất Quản trị viên thành công.');
    }
}
