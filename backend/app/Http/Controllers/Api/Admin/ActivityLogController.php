<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ActivityLogController extends BaseApiController
{
    /**
     * GET /api/v1/admin/activity-logs
     * Tra cứu nhật ký thao tác hệ thống (Audit Log)
     */
    public function index(Request $request): JsonResponse
    {
        $query = DB::table('activity_logs')->orderBy('created_at', 'desc');

        if ($request->filled('module') && $request->input('module') !== 'ALL') {
            $query->where('module', strtoupper((string)$request->input('module')));
        }
        if ($request->filled('action') && $request->input('action') !== 'ALL') {
            $query->where('action', strtoupper((string)$request->input('action')));
        }
        if ($request->filled('search')) {
            $s = '%' . trim((string)$request->input('search')) . '%';
            $query->where(function ($q) use ($s) {
                $q->where('actor_username', 'LIKE', $s)
                  ->orWhere('actor_name', 'LIKE', $s)
                  ->orWhere('target_id', 'LIKE', $s)
                  ->orWhere('description', 'LIKE', $s);
            });
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $query->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [(string)$request->input('month')]);
        }

        $perPage = min(100, max(10, (int)$request->input('per_page', 30)));
        $page = max(1, (int)$request->input('page', 1));
        $total = $query->count();
        $rows = $query->offset(($page - 1) * $perPage)->limit($perPage)->get();

        return $this->successResponse([
            'items' => $rows,
            'meta' => [
                'total' => $total,
                'page' => $page,
                'per_page' => $perPage,
                'total_pages' => (int)ceil($total / $perPage),
            ],
        ], 'Lấy nhật ký hoạt động thành công.');
    }

    /**
     * GET /api/v1/admin/activity-logs/export
     */
    public function exportExcel(Request $request)
    {
        $query = DB::table('activity_logs')->orderBy('created_at', 'desc');
        if ($request->filled('module') && $request->input('module') !== 'ALL') {
            $query->where('module', strtoupper((string)$request->input('module')));
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $query->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [(string)$request->input('month')]);
        }
        $rows = $query->limit(2000)->get();
        $rowCount = $rows->count();

        $filename = 'NhatKyHeThong_' . date('Y-m-d_His') . '.csv';
        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['ID', 'Thời gian', 'Tài khoản', 'Người thực hiện', 'Vai trò', 'Phân hệ', 'Hành động', 'Đối tượng', 'Mô tả chi tiết', 'IP']);
            foreach ($rows as $r) {
                fputcsv($out, [
                    $r->id,
                    $r->created_at,
                    $r->actor_username,
                    $r->actor_name,
                    $r->actor_role,
                    $r->module,
                    $r->action,
                    $r->target_id ?? '',
                    $r->description ?? '',
                    $r->ip_address ?? '',
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }
}
