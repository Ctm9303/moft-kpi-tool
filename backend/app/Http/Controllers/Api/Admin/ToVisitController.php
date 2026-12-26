<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Resources\ToVisitPlanResource;
use App\Models\ToVisitPlan;
use App\Services\GreedyToVisitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class ToVisitController extends BaseApiController
{
    protected GreedyToVisitService $toVisitService;

    public function __construct(GreedyToVisitService $toVisitService)
    {
        $this->toVisitService = $toVisitService;
    }

    /**
     * POST /api/v1/admin/tovisit/generate
     * Chạy thuật toán Greedy sinh kế hoạch viếng thăm ToVisit (Hỗ trợ chạy bằng file Outlet List hoặc dữ liệu hệ thống)
     */
    public function generate(Request $request): JsonResponse
    {
        $monthYear = (int)$request->input('month_year', date('Ym'));
        $file = $request->file('file') ?? $request->file('outlet_file');

        $result = $this->toVisitService->generateToVisitPlans($monthYear, $file);

        $msg = $file 
            ? "Chạy thuật toán Greedy từ file Outlet List thành công: Đã nạp và tối ưu {$result['total_plans']} lượt viếng thăm, phủ {$result['total_mers_covered']} nhân viên MER."
            : "Chạy thuật toán Greedy thành công: Đã sinh {$result['total_plans']} lượt viếng thăm, phủ {$result['total_mers_covered']} nhân viên MER.";

        return $this->successResponse($result, $msg);
    }

    /**
     * GET /api/v1/admin/tovisit/plans
     */
    public function index(Request $request): JsonResponse
    {
        $query = ToVisitPlan::with(['outlet', 'kas', 'merchandiser', 'audit']);

        if ($request->filled('month_year')) {
            $query->where('month_year', $request->input('month_year'));
        }

        if ($request->filled('kas_id')) {
            $query->where('kas_id', $request->input('kas_id'));
        }

        if ($request->filled('mer_id')) {
            $query->where('mer_id', $request->input('mer_id'));
        }

        if ($request->filled('tovisit_type') && $request->input('tovisit_type') !== 'ALL') {
            $query->where('tovisit_type', $request->input('tovisit_type'));
        }

        $plans = $query->orderBy('priority', 'asc')->paginate((int)$request->input('per_page', 50));

        return $this->successResponse(
            ToVisitPlanResource::collection($plans),
            'Lấy danh sách kế hoạch viếng thăm ToVisit thành công.',
            200,
            [
                'current_page' => $plans->currentPage(),
                'per_page' => $plans->perPage(),
                'total' => $plans->total(),
                'total_pages' => $plans->lastPage(),
            ]
        );
    }

    /**
     * POST /api/v1/admin/tovisit/plans (CREATE SINGLE PLAN)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'outlet_id' => 'required|exists:outlets,id',
            'mer_id' => 'required|exists:merchandisers,id',
            'kas_id' => 'required|exists:users,id',
            'tovisit_type' => 'required|in:TOVISIT_1,TOVISIT_2',
            'priority' => 'required|string',
            'visit_date' => 'required|date',
            'month_year' => 'required|integer',
        ]);

        $plan = ToVisitPlan::create($validated);

        return $this->successResponse($plan, 'Tạo kế hoạch viếng thăm ToVisit thành công.', 201);
    }

    /**
     * DELETE /api/v1/admin/tovisit/plans/{id}
     */
    public function destroy(int $id): JsonResponse
    {
        $plan = ToVisitPlan::findOrFail($id);
        $plan->delete();

        return $this->successResponse(null, "Đã xóa kế hoạch ToVisit #{$id}.");
    }

    /**
     * PUT /api/v1/admin/tovisit/replace-outlet
     * Kích hoạt cửa hàng dự phòng ToVisit 2
     */
    public function replaceOutlet(Request $request): JsonResponse
    {
        $request->validate([
            'failed_plan_id' => 'required|exists:tovisit_plans,id',
            'replacement_plan_id' => 'required|exists:tovisit_plans,id',
            'reason' => 'required|string',
        ]);

        $this->toVisitService->replaceOutlet(
            (int)$request->input('failed_plan_id'),
            (int)$request->input('replacement_plan_id'),
            $request->input('reason')
        );

        return $this->successResponse(null, 'Kích hoạt cửa hàng dự phòng thay thế thành công.');
    }

    /**
     * GET /api/v1/admin/tovisit/export-excel
     * Xuất file Select Store (.xlsx) từ kết quả chạy ToVisit
     */
    public function exportExcel(Request $request)
    {
        $query = ToVisitPlan::with(['outlet', 'kas', 'merchandiser'])->orderBy('priority', 'asc');
        if ($request->filled('month_year') && $request->input('month_year') !== 'ALL') {
            $query->where('month_year', (int)str_replace('-', '', (string)$request->input('month_year')));
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $query->where('month_year', (int)str_replace('-', '', (string)$request->input('month')));
        }
        if ($request->filled('tovisit_type') && $request->input('tovisit_type') !== 'ALL') {
            $query->where('tovisit_type', $request->input('tovisit_type'));
        }
        if ($request->filled('account') && $request->input('account') !== 'ALL') {
            $acc = $request->input('account');
            $query->whereHas('outlet', fn($oq) => $oq->where('account', 'LIKE', "%{$acc}%"));
        }
        if ($request->filled('area_id') && $request->input('area_id') !== 'ALL') {
            $area = $request->input('area_id');
            $query->whereHas('outlet', fn($oq) => $oq->where('area_id', $area));
        }
        if ($request->filled('province') && $request->input('province') !== 'ALL') {
            $prov = $request->input('province');
            $query->whereHas('outlet', fn($oq) => $oq->where('province', 'LIKE', "%{$prov}%"));
        }
        $plans = $query->get();
        $rowCount = $plans->count();

        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Select_Store');

        $headers = [
            'STT', 'Mã cửa hàng', 'Tên cửa hàng', 'Địa chỉ', 'Nhóm/Chuỗi', 'Phân khúc',
            'Phân hạng', 'Khu vực', 'Tỉnh/Thành phố', 'KAS phụ trách', 'MER Code',
            'Loại ToVisit', 'Độ ưu tiên', 'Ngày viếng thăm', 'Tháng'
        ];
        $sheet->fromArray([$headers], null, 'A1');

        $rowNum = 2;
        foreach ($plans as $idx => $p) {
            $sheet->fromArray([[
                $idx + 1,
                $p->outlet?->id ?? $p->outlet_id,
                $p->outlet?->name ?? '',
                $p->outlet?->address ?? '',
                $p->outlet?->account ?? '',
                $p->outlet?->segment ?? '',
                $p->outlet?->tier ?? '',
                $p->outlet?->area_id ?? '',
                $p->outlet?->province ?? '',
                $p->kas?->full_name ?? $p->kas?->username ?? ('KAS #' . $p->kas_id),
                $p->merchandiser?->full_name ?? $p->mer_id,
                $p->tovisit_type,
                $p->priority,
                $p->visit_date,
                $p->month_year,
            ]], null, 'A' . $rowNum);
            $rowNum++;
        }

        $writer = new Xlsx($spreadsheet);
        $fileName = 'select_store_tovisit_' . date('Y-m-d_His') . '.xlsx';
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }

    /**
     * POST /api/v1/admin/tovisit/bulk-delete
     * Hỗ trợ SELECTED, FILTERED (tháng/loại ToVisit/tier/khu vực/tỉnh/tìm mã), ALL + dry_run xem trước
     */
    public function bulkDelete(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'scope' => 'required|in:ALL,MONTH,FILTERED,SELECTED',
            'dry_run' => 'nullable|boolean',
            'ids' => 'nullable|array',
            'month' => 'nullable|string',
            'search' => 'nullable|string',
            'tovisit_type' => 'nullable|string',
            'tier' => 'nullable|string',
            'area_id' => 'nullable|string',
            'province' => 'nullable|string',
        ]);

        $query = ToVisitPlan::with('outlet');
        $scope = $validated['scope'];

        if ($scope === 'SELECTED') {
            $idsIn = array_values(array_filter($validated['ids'] ?? []));
            if (empty($idsIn)) {
                return $this->errorResponse('Vui lòng tick chọn ít nhất 1 kế hoạch ToVisit cần xóa.', 422);
            }
            $query->whereIn('id', $idsIn);
        } elseif ($scope === 'FILTERED' || $scope === 'MONTH') {
            $hasAnyFilter = false;
            if (!empty($validated['search'])) {
                $s = trim($validated['search']);
                $query->where(function ($q) use ($s) {
                    $q->where('outlet_id', 'LIKE', "%{$s}%")
                      ->orWhereHas('outlet', fn($oq) => $oq->where('name', 'LIKE', "%{$s}%"));
                });
                $hasAnyFilter = true;
            }
            if (!empty($validated['month']) && $validated['month'] !== 'ALL') {
                $ymInt = (int)str_replace('-', '', trim($validated['month']));
                $query->where('month_year', $ymInt);
                $hasAnyFilter = true;
            }
            if (!empty($validated['tovisit_type']) && $validated['tovisit_type'] !== 'ALL') {
                $query->where('tovisit_type', $validated['tovisit_type']);
                $hasAnyFilter = true;
            }
            if (!empty($validated['tier']) && $validated['tier'] !== 'ALL') {
                $tier = $validated['tier'];
                $query->whereHas('outlet', fn($oq) => $oq->where('tier', $tier));
                $hasAnyFilter = true;
            }
            if (!empty($validated['area_id']) && $validated['area_id'] !== 'ALL') {
                $area = $validated['area_id'];
                $query->whereHas('outlet', fn($oq) => $oq->where('area_id', $area));
                $hasAnyFilter = true;
            }
            if (!empty($validated['province']) && $validated['province'] !== 'ALL') {
                $prov = trim($validated['province']);
                $query->whereHas('outlet', fn($oq) => $oq->where('province', 'LIKE', "%{$prov}%"));
                $hasAnyFilter = true;
            }
            if (!$hasAnyFilter) {
                return $this->errorResponse('Vui lòng chọn ít nhất 1 điều kiện lọc (Tháng, Loại ToVisit, Tier, Khu vực, Tỉnh hoặc Mã CH).', 422);
            }
        }

        if (!empty($validated['dry_run'])) {
            $matchedCount = (clone $query)->count();
            $samples = (clone $query)->limit(5)->get()->map(fn($p) => [
                'id' => (string)$p->id,
                'label' => "#{$p->outlet_id} — " . ($p->outlet?->name ?? 'Cửa hàng') . " (ToVisit {$p->tovisit_type} • {$p->month_year})",
            ])->values();
            return $this->successResponse([
                'matched_count' => $matchedCount,
                'sample_items' => $samples,
            ], "Tìm thấy {$matchedCount} kế hoạch ToVisit khớp điều kiện.");
        }

        $deletedCount = DB::transaction(function () use ($query, $scope) {
            if ($scope === 'ALL') {
                DB::table('store_assignments')->delete();
                return ToVisitPlan::query()->delete();
            }
            $plans = $query->get(['id', 'outlet_id', 'month_year']);
            if ($plans->isEmpty()) return 0;
            $planIds = $plans->pluck('id')->all();
            $outletIds = $plans->pluck('outlet_id')->unique()->all();
            $months = $plans->pluck('month_year')->unique()->all();
            DB::table('store_assignments')->whereIn('outlet_id', $outletIds)->whereIn('month_year', $months)->delete();
            return ToVisitPlan::whereIn('id', $planIds)->delete();
        });

        \App\Services\ActivityLogger::log($request, 'BULK_DELETE', 'TOVISIT', $scope, "Xóa {$deletedCount} kế hoạch ToVisit theo chế độ {$scope}.");

        $msg = $deletedCount > 0
            ? "Đã xóa {$deletedCount} kế hoạch ToVisit cùng phân bổ KAS liên quan."
            : "Không có kế hoạch ToVisit nào khớp điều kiện đã chọn.";
        return $this->successResponse(['deleted_count' => $deletedCount], $msg);
    }

    /**
     * POST /api/v1/admin/tovisit/publish-to-kas
     * Đẩy danh sách Select Store lên Portal của KAS & Cửa hàng làm việc
     */
    public function publishToKas(Request $request): JsonResponse
    {
        $query = ToVisitPlan::with(['outlet', 'kas']);
        if ($request->filled('month_year')) {
            $query->where('month_year', $request->input('month_year'));
        }
        $plans = $query->get();

        if ($plans->isEmpty()) {
            return $this->errorResponse('Chưa có kế hoạch ToVisit nào để đẩy lên Portal KAS.', 400);
        }

        $synced = 0;
        foreach ($plans as $p) {
            $kasCode = $p->kas?->username ?? ('KAS_' . $p->kas_id);
            $kasName = $p->kas?->name ?? $kasCode;

            DB::table('store_assignments')->updateOrInsert(
                [
                    'outlet_id' => $p->outlet_id,
                    'staff_code' => $kasCode,
                ],
                [
                    'staff_id' => $p->kas_id,
                    'staff_name' => $kasName,
                    'role_code' => 'KAS',
                    'role_name' => 'Key Account Supervisor',
                    'month_year' => $p->month_year,
                    'tovisit_type' => (string)$p->tovisit_type,
                    'priority' => (string)$p->priority,
                    'updated_at' => now(),
                ]
            );
            $synced++;
        }

        return $this->successResponse([
            'synced_count' => $synced,
        ], "Đã đẩy thành công {$synced} phân bổ cửa hàng lên Portal của KAS và mục Cửa hàng làm việc.");
    }
}
