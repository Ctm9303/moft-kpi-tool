<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Handle an incoming request.
     * Kiểm tra vai trò của người dùng trong bảng users (KAS, AUDITOR, CLIENT)
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  string  ...$roles
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Yêu cầu đăng nhập để tiếp tục.',
            ], 401);
        }

        // Nếu user thuộc bảng users, kiểm tra trường role_id
        if (isset($user->role_id) && in_array($user->role_id, $roles)) {
            return $next($request);
        }

        return response()->json([
            'success' => false,
            'message' => 'Bạn không có quyền truy cập vào chức năng này.',
            'required_roles' => $roles,
        ], 403);
    }
}
