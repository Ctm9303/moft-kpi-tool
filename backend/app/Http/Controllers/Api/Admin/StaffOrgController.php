<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StaffOrgController extends BaseApiController
{
    /**
     * GET /api/v1/admin/staff-stores
     * Danh sách cửa hàng làm việc + nhân viên/KAS được phân bổ
     */
    public function staffStores(Request $request): JsonResponse
    {
        $perPage = max(1, min(50, (int)$request->input('per_page', 12)));
        $search = trim((string)$request->input('search', ''));

        $query = DB::table('outlets')->select(
            'id',
            'name',
            'address',
            'district',
            'province',
            'segment',
            'tier',
            'area_id',
            'account'
        );
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('id', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%")
                  ->orWhere('address', 'like', "%{$search}%");
            });
        }

        $outlets = $query->orderBy('id', 'desc')->paginate($perPage);
        $outletIds = collect($outlets->items())->pluck('id')->all();

        $assignments = [];
        if (!empty($outletIds)) {
            $rows = DB::table('store_assignments')
                ->whereIn('outlet_id', $outletIds)
                ->orderBy('id', 'asc')
                ->get();
            foreach ($rows as $r) {
                $assignments[(string)$r->outlet_id][] = $r;
            }
        }

        $items = collect($outlets->items())->map(function ($o) use ($assignments) {
            return [
                'id' => $o->id,
                'outlet_code' => $o->id,
                'outlet_name' => $o->name,
                'address' => trim(implode(', ', array_filter([$o->address, $o->district, $o->province]))),
                'channel' => $o->segment ?: 'Mini',
                'tier' => $o->tier ?: 'Silver',
                'area' => $o->area_id ?: 'GHCM',
                'region' => $o->province ?: '',
                'account' => $o->account ?: '',
                'assignments' => $assignments[(string)$o->id] ?? [],
            ];
        })->values();

        return $this->successResponse($items, 'Lấy danh sách cửa hàng làm việc thành công.', 200, [
            'current_page' => $outlets->currentPage(),
            'per_page' => $outlets->perPage(),
            'total' => $outlets->total(),
            'total_pages' => $outlets->lastPage(),
        ]);
    }

    /**
     * POST /api/v1/admin/staff-stores
     */
    public function assignStaffStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'outlet_id' => 'required|integer|exists:outlets,id',
            'staff_code' => 'required|string|max:100',
            'staff_name' => 'nullable|string|max:255',
            'role_code' => 'nullable|string|max:100',
            'role_name' => 'nullable|string|max:255',
        ]);

        $staff = DB::table('staffs')->where('staff_code', $validated['staff_code'])->orWhere('username', $validated['staff_code'])->first();

        $id = DB::table('store_assignments')->insertGetId([
            'outlet_id' => $validated['outlet_id'],
            'staff_id' => $staff->id ?? null,
            'staff_code' => $validated['staff_code'],
            'staff_name' => $validated['staff_name'] ?: ($staff->full_name ?? $validated['staff_code']),
            'role_code' => $validated['role_code'] ?: ($staff->position_code ?? 'KAS'),
            'role_name' => $validated['role_name'] ?: ($staff->position_title ?? 'Key Account Supervisor'),
            'month_year' => (int)date('Ym'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $row = DB::table('store_assignments')->where('id', $id)->first();
        return $this->successResponse($row, 'Đã phân bổ nhân viên vào cửa hàng.', 201);
    }

    /**
     * DELETE /api/v1/admin/staff-stores/{id}
     */
    public function removeStaffStore(int $id): JsonResponse
    {
        DB::table('store_assignments')->where('id', $id)->delete();
        return $this->successResponse(null, 'Đã gỡ phân bổ nhân viên khỏi cửa hàng.');
    }

    /**
     * GET /api/v1/portal/my-stores
     * Lấy danh sách cửa hàng thực tế đã được phân bổ (từ store_assignments + tovisit_plans) JOIN outlets.
     * Nếu Admin đã xóa danh sách cửa hàng hoặc chưa phân bổ ToVisit/Nhân viên -> trả về mảng rỗng [].
     */
    public function portalMyStores(Request $request): JsonResponse
    {
        $staffCode = trim((string)$request->input('staff_code', ''));
        $limit = max(1, min(200, (int)$request->input('limit', 100)));

        $resultMap = [];

        // 1. Ưu tiên cửa hàng đã phân bổ trực tiếp qua store_assignments (JOIN outlets còn tồn tại)
        $saQuery = DB::table('store_assignments as sa')
            ->join('outlets as o', DB::raw('CAST(sa.outlet_id AS CHAR)'), '=', 'o.id')
            ->select(
                'sa.id as assignment_id',
                'sa.staff_code',
                'sa.staff_name',
                'sa.role_code',
                'sa.tovisit_type',
                'sa.priority',
                'sa.month_year',
                'o.id as outlet_id',
                'o.name as outlet_name',
                'o.address',
                'o.district',
                'o.province',
                'o.segment',
                'o.tier',
                'o.area_id',
                'o.account',
                'o.latitude',
                'o.longitude'
            );

        if ($staffCode !== '') {
            $saQuery->where('sa.staff_code', $staffCode);
        }

        foreach ($saQuery->orderBy('sa.priority', 'asc')->orderBy('sa.id', 'desc')->limit($limit)->get() as $r) {
            $code = (string)$r->outlet_id;
            $resultMap[$code] = [
                'assignment_id' => $r->assignment_id,
                'staff_code' => $r->staff_code,
                'staff_name' => $r->staff_name,
                'role_code' => $r->role_code ?? 'KAS',
                'tovisit_type' => $r->tovisit_type ?? 1,
                'priority' => $r->priority ?? 'P1',
                'month_year' => $r->month_year,
                'outlet_id' => $code,
                'outlet_code' => $code,
                'outlet_name' => $r->outlet_name,
                'address' => trim(implode(', ', array_filter([$r->address, $r->district, $r->province]))),
                'channel' => $r->segment ?: 'Mini',
                'segment' => $r->segment ?: 'Mini',
                'tier' => $r->tier ?: 'Gold',
                'area' => $r->area_id ?: 'GHCM',
                'region' => $r->province ?: '',
                'account' => $r->account ?: '',
                'latitude' => $r->latitude !== null ? (float)$r->latitude : null,
                'longitude' => $r->longitude !== null ? (float)$r->longitude : null,
            ];
        }

        // 2. Bổ sung cửa hàng đã lên kế hoạch khảo sát trong tovisit_plans (tovisit_type = 1) JOIN outlets
        if (count($resultMap) < $limit) {
            $remaining = $limit - count($resultMap);
            $tpQuery = DB::table('tovisit_plans as tp')
                ->join('outlets as o', 'tp.outlet_id', '=', 'o.id')
                ->where('tp.tovisit_type', 1)
                ->select(
                    'tp.id as assignment_id',
                    'tp.mer_id as staff_code',
                    'tp.priority',
                    'tp.tovisit_type',
                    'tp.month_year',
                    'o.id as outlet_id',
                    'o.name as outlet_name',
                    'o.address',
                    'o.district',
                    'o.province',
                    'o.segment',
                    'o.tier',
                    'o.area_id',
                    'o.account',
                    'o.latitude',
                    'o.longitude'
                );

            if ($staffCode !== '') {
                $tpQuery->where(function ($q) use ($staffCode) {
                    $q->where('tp.mer_id', $staffCode)
                      ->orWhere('tp.kas_id', $staffCode);
                });
            }

            $tpRows = $tpQuery->orderBy('tp.month_year', 'desc')
                ->orderBy('tp.priority', 'asc')
                ->limit($remaining * 2)
                ->get();

            foreach ($tpRows as $r) {
                $code = (string)$r->outlet_id;
                if (isset($resultMap[$code])) continue;
                $resultMap[$code] = [
                    'assignment_id' => $r->assignment_id,
                    'staff_code' => $r->staff_code,
                    'staff_name' => null,
                    'role_code' => 'KAS',
                    'tovisit_type' => $r->tovisit_type,
                    'priority' => $r->priority ?: 'P1',
                    'month_year' => $r->month_year,
                    'outlet_id' => $code,
                    'outlet_code' => $code,
                    'outlet_name' => $r->outlet_name,
                    'address' => trim(implode(', ', array_filter([$r->address, $r->district, $r->province]))),
                    'channel' => $r->segment ?: 'Mini',
                    'segment' => $r->segment ?: 'Mini',
                    'tier' => $r->tier ?: 'Gold',
                    'area' => $r->area_id ?: 'GHCM',
                    'region' => $r->province ?: '',
                    'account' => $r->account ?: '',
                    'latitude' => $r->latitude !== null ? (float)$r->latitude : null,
                    'longitude' => $r->longitude !== null ? (float)$r->longitude : null,
                ];
                if (count($resultMap) >= $limit) break;
            }
        }

        return $this->successResponse(array_values($resultMap), 'Lấy danh sách cửa hàng Portal KAS thành công.');
    }

    /**
     * GET /api/v1/admin/portal/backup-stores?exclude_outlet_id=...
     * Lấy danh sách cửa hàng dự phòng (ToVisit 2 hoặc cửa hàng khác trong DB) để KAS kích hoạt thay thế khi điểm bán đóng cửa
     */
    public function portalBackupStores(Request $request): JsonResponse
    {
        $excludeId = trim((string)$request->input('exclude_outlet_id', ''));
        $map = [];

        // 1. Ưu tiên cửa hàng trong tovisit_plans có tovisit_type = 2 (Dự phòng chính thức)
        $backupPlans = DB::table('tovisit_plans as tp')
            ->join('outlets as o', 'tp.outlet_id', '=', 'o.id')
            ->where('tp.tovisit_type', 2)
            ->when($excludeId !== '', fn($q) => $q->where('o.id', '!=', $excludeId))
            ->select('o.id', 'o.name', 'o.address', 'o.district', 'o.province', 'o.tier', 'o.segment', 'o.area_id', 'o.latitude', 'o.longitude')
            ->limit(25)
            ->get();

        foreach ($backupPlans as $o) {
            $id = (string)$o->id;
            $map[$id] = [
                'outlet_id' => $id,
                'outlet_name' => $o->name,
                'address' => trim(implode(', ', array_filter([$o->address, $o->district, $o->province]))),
                'tier' => $o->tier ?: 'Gold',
                'segment' => $o->segment ?: 'Mini',
                'area' => $o->area_id ?: 'GHCM',
                'latitude' => $o->latitude !== null ? (float)$o->latitude : null,
                'longitude' => $o->longitude !== null ? (float)$o->longitude : null,
                'source' => 'TOVISIT_2',
            ];
        }

        // 2. Nếu chưa đủ 10 cửa hàng dự phòng, bổ sung thêm cửa hàng active khác từ bảng outlets
        if (count($map) < 10) {
            $more = DB::table('outlets as o')
                ->where('o.is_active', 1)
                ->when($excludeId !== '', fn($q) => $q->where('o.id', '!=', $excludeId))
                ->select('o.id', 'o.name', 'o.address', 'o.district', 'o.province', 'o.tier', 'o.segment', 'o.area_id', 'o.latitude', 'o.longitude')
                ->limit(20)
                ->get();

            foreach ($more as $o) {
                $id = (string)$o->id;
                if (isset($map[$id])) continue;
                $map[$id] = [
                    'outlet_id' => $id,
                    'outlet_name' => $o->name,
                    'address' => trim(implode(', ', array_filter([$o->address, $o->district, $o->province]))),
                    'tier' => $o->tier ?: 'Gold',
                    'segment' => $o->segment ?: 'Mini',
                    'area' => $o->area_id ?: 'GHCM',
                    'latitude' => $o->latitude !== null ? (float)$o->latitude : null,
                    'longitude' => $o->longitude !== null ? (float)$o->longitude : null,
                    'source' => 'OUTLET_POOL',
                ];
                if (count($map) >= 15) break;
            }
        }

        return $this->successResponse(array_values($map), 'Lấy danh sách cửa hàng dự phòng thành công.');
    }

    /**
     * POST /api/v1/admin/portal/activate-backup
     * Kích hoạt cửa hàng dự phòng (ToVisit 2) thay thế cho cửa hàng đóng cửa/từ chối
     */
    public function activateBackupStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'failed_outlet_id' => 'required|string|max:50',
            'replacement_outlet_id' => 'required|string|max:50',
            'reason' => 'required|string|max:500',
            'staff_code' => 'nullable|string|max:100',
            'staff_name' => 'nullable|string|max:255',
        ]);

        $replacement = DB::table('outlets')->where('id', $validated['replacement_outlet_id'])->first();
        if (!$replacement) {
            return $this->errorResponse('Không tìm thấy cửa hàng thay thế trong hệ thống.', 404);
        }

        $staffCode = $validated['staff_code'] ?: ($request->user()->username ?? '80704164');
        $staffName = $validated['staff_name'] ?: ($request->user()->full_name ?? 'KAS Field');

        $exists = DB::table('store_assignments')
            ->where('outlet_id', $validated['replacement_outlet_id'])
            ->where('staff_code', $staffCode)
            ->exists();

        if (!$exists) {
            DB::table('store_assignments')->insert([
                'outlet_id' => $validated['replacement_outlet_id'],
                'staff_code' => $staffCode,
                'staff_name' => $staffName,
                'role_code' => 'KAS',
                'role_name' => 'Key Account Supervisor',
                'month_year' => (int)date('Ym'),
                'tovisit_type' => '1',
                'priority' => 'P1_REPLACE',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        \App\Services\ActivityLogger::log(
            $request,
            'REPLACE_OUTLET',
            'KAS_PORTAL',
            $validated['failed_outlet_id'],
            "KAS {$staffCode} kích hoạt cửa hàng dự phòng #{$validated['replacement_outlet_id']} ({$replacement->name}) thay thế cho #{$validated['failed_outlet_id']}. Lý do: {$validated['reason']}."
        );

        return $this->successResponse([
            'failed_outlet_id' => $validated['failed_outlet_id'],
            'replacement_outlet_id' => (string)$replacement->id,
            'replacement_outlet_name' => $replacement->name,
        ], "Đã kích hoạt cửa hàng dự phòng #{$replacement->id} ({$replacement->name}) vào tuyến của KAS.");
    }

    /**
     * GET /api/v1/admin/positions
     */
    public function positions(): JsonResponse
    {
        $rows = DB::table('staff_positions')->orderBy('level', 'desc')->orderBy('code', 'asc')->get();
        return $this->successResponse($rows, 'Lấy danh sách chức vụ làm việc thành công.');
    }

    /**
     * POST /api/v1/admin/positions
     */
    public function storePosition(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => 'required|string|max:100|unique:staff_positions,code',
            'description' => 'nullable|string|max:255',
            'display_name' => 'required|string|max:255',
            'level' => 'nullable|integer',
            'is_manager' => 'nullable|boolean',
            'permissions_count' => 'nullable|integer',
            'parent_code' => 'nullable|string|max:100',
        ]);

        $id = DB::table('staff_positions')->insertGetId([
            'code' => $validated['code'],
            'description' => $validated['description'] ?? '',
            'display_name' => $validated['display_name'],
            'level' => (int)($validated['level'] ?? 0),
            'is_manager' => !empty($validated['is_manager']) ? 1 : 0,
            'permissions_count' => (int)($validated['permissions_count'] ?? 0),
            'parent_code' => $validated['parent_code'] ?? 'ADMIN',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $this->successResponse(DB::table('staff_positions')->where('id', $id)->first(), 'Tạo chức vụ làm việc thành công.', 201);
    }

    /**
     * PUT /api/v1/admin/positions/{id}
     */
    public function updatePosition(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'description' => 'nullable|string|max:255',
            'display_name' => 'required|string|max:255',
            'level' => 'nullable|integer',
            'is_manager' => 'nullable|boolean',
            'permissions_count' => 'nullable|integer',
            'parent_code' => 'nullable|string|max:100',
        ]);

        DB::table('staff_positions')->where('id', $id)->update([
            'description' => $validated['description'] ?? '',
            'display_name' => $validated['display_name'],
            'level' => (int)($validated['level'] ?? 0),
            'is_manager' => !empty($validated['is_manager']) ? 1 : 0,
            'permissions_count' => (int)($validated['permissions_count'] ?? 0),
            'parent_code' => $validated['parent_code'] ?? 'ADMIN',
            'updated_at' => now(),
        ]);

        return $this->successResponse(DB::table('staff_positions')->where('id', $id)->first(), 'Cập nhật chức vụ làm việc thành công.');
    }

    /**
     * DELETE /api/v1/admin/positions/{id}
     */
    public function destroyPosition(int $id): JsonResponse
    {
        DB::table('staff_positions')->where('id', $id)->delete();
        return $this->successResponse(null, 'Đã xóa chức vụ làm việc.');
    }

    /**
     * GET /api/v1/admin/organization
     */
    public function organization(): JsonResponse
    {
        $positions = DB::table('staff_positions')->orderBy('level', 'desc')->get();
        $staffCounts = DB::table('staffs')
            ->select('position_code', DB::raw('COUNT(*) as total'))
            ->groupBy('position_code')
            ->pluck('total', 'position_code');

        $stats = $positions->map(function ($p) use ($staffCounts) {
            return [
                'code' => $p->code,
                'display_name' => $p->display_name,
                'level' => $p->level,
                'parent_code' => $p->parent_code,
                'staff_count' => (int)($staffCounts[$p->code] ?? 0),
            ];
        })->values();

        return $this->successResponse([
            'stats' => $stats,
        ], 'Lấy dữ liệu sơ đồ tổ chức thành công.');
    }
}
