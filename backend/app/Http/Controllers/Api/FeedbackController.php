<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FeedbackController extends BaseApiController
{
    /**
     * GET /api/v1/feedbacks?outlet_id=...&audit_id=...&sender_role=...
     * Lấy toàn bộ phản hồi 2 chiều (KAS / CLIENT / ADMIN) cho 1 cửa hàng hoặc toàn hệ thống
     */
    public function index(Request $request): JsonResponse
    {
        $query = DB::table('audit_feedbacks')->orderBy('created_at', 'desc');

        if ($request->filled('outlet_id')) {
            $query->where('outlet_id', (string)$request->input('outlet_id'));
        }
        if ($request->filled('audit_id')) {
            $query->where('audit_id', (string)$request->input('audit_id'));
        }
        if ($request->filled('sender_role') && $request->input('sender_role') !== 'ALL') {
            $query->where('sender_role', strtoupper((string)$request->input('sender_role')));
        }

        $rows = $query->limit(200)->get();

        return $this->successResponse([
            'items' => $rows,
            'kas_comments' => $rows->where('sender_role', 'KAS')->values(),
            'client_comments' => $rows->where('sender_role', 'CLIENT')->values(),
            'admin_comments' => $rows->where('sender_role', 'ADMIN')->values(),
        ], 'Lấy danh sách phản hồi thành công.');
    }

    /**
     * POST /api/v1/feedbacks
     * Lưu phản hồi mới từ KAS, Khách hàng (CLIENT) hoặc trả lời của ADMIN
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'outlet_id' => 'required|string|max:50',
            'audit_id' => 'nullable|string|max:50',
            'sender_role' => 'required|in:KAS,CLIENT,ADMIN',
            'sender_name' => 'nullable|string|max:150',
            'sender_username' => 'nullable|string|max:100',
            'content' => 'required|string|min:2|max:2000',
        ], [
            'content.required' => 'Vui lòng nhập nội dung phản hồi.',
            'content.min' => 'Nội dung phản hồi quá ngắn (tối thiểu 2 ký tự).',
        ]);

        $authUser = $request->user();
        $senderName = ($validated['sender_name'] ?? null)
            ?: ($authUser->full_name ?? $authUser->name ?? $authUser->username ?? $validated['sender_role']);
        $senderUsername = ($validated['sender_username'] ?? null)
            ?: ($authUser->username ?? null);

        $id = DB::table('audit_feedbacks')->insertGetId([
            'outlet_id' => $validated['outlet_id'],
            'audit_id' => $validated['audit_id'] ?? null,
            'sender_role' => strtoupper($validated['sender_role']),
            'sender_name' => $senderName,
            'sender_username' => $senderUsername,
            'content' => trim($validated['content']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $row = DB::table('audit_feedbacks')->where('id', $id)->first();
        return $this->successResponse($row, 'Đã gửi phản hồi thành công!', 201);
    }

    /**
     * DELETE /api/v1/feedbacks/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        DB::table('audit_feedbacks')->where('id', $id)->delete();
        return $this->successResponse(null, 'Đã xóa phản hồi.');
    }
}
