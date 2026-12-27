<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Http\Requests\Outlet\ImportOutletRequest;
use App\Http\Resources\OutletResource;
use App\Models\Outlet;
use App\Models\KpiTarget;
use App\Services\OutletImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OutletController extends BaseApiController
{
    protected OutletImportService $outletService;

    public function __construct(OutletImportService $outletService)
    {
        $this->outletService = $outletService;
    }

    /**
     * POST /api/v1/admin/outlets/import-excel
     */
    public function importExcel(ImportOutletRequest $request): JsonResponse
    {
        $result = $this->outletService->importFromExcel(
            $request->file('file'),
            (int)$request->input('month_year', date('Ym'))
        );

        return $this->successResponse(
            $result,
            "Đã import thành công {$result['imported_count']} cửa hàng và khởi tạo KPI tháng {$result['month_year']}."
        );
    }

    /**
     * GET /api/v1/admin/outlets
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['search', 'account', 'segment', 'tier', 'province', 'area_id', 'month']);
        $perPage = (int)$request->input('per_page', 50);

        $outlets = $this->outletService->getOutletsList($filters, $perPage);

        return $this->successResponse(
            OutletResource::collection($outlets),
            'Lấy danh sách cửa hàng thành công.',
            200,
            [
                'current_page' => $outlets->currentPage(),
                'per_page' => $outlets->perPage(),
                'total' => $outlets->total(),
                'total_pages' => $outlets->lastPage(),
            ]
        );
    }

    /**
     * POST /api/v1/admin/outlets (CREATE)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9_-]{3,50}$/', 'unique:outlets,id'],
            'name' => 'required|string|min:2|max:150',
            'account' => 'required|string|max:50',
            'tier' => 'required|in:PLATINUM,GOLD,SILVER,BRONZE,Platinum,Gold,Silver,Bronze',
            'segment' => 'required|in:HYPER,SUPER,CVS,PROVISION,H&S,Mini',
            'address' => 'required|string|min:4|max:255',
            'ward' => 'nullable|string|max:100',
            'district' => 'required|string|max:100',
            'province' => 'required|string|max:100',
            'area_id' => 'required|string|max:20',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'is_active' => 'boolean',
        ], [
            'id.required' => 'Mã cửa hàng là bắt buộc.',
            'id.regex' => 'Mã cửa hàng chỉ gồm chữ không dấu, số, gạch ngang/dưới (3–50 ký tự).',
            'id.unique' => 'Mã cửa hàng này đã tồn tại trên hệ thống.',
            'name.required' => 'Tên cửa hàng là bắt buộc.',
            'address.required' => 'Địa chỉ điểm bán là bắt buộc.',
            'latitude.between' => 'Vĩ độ phải nằm trong khoảng -90 đến 90.',
            'longitude.between' => 'Kinh độ phải nằm trong khoảng -180 đến 180.',
        ]);

        $outlet = DB::transaction(function () use ($validated) {
            $o = Outlet::create($validated);

            // Tự động tạo KPI Target mặc định theo phân hạng
            $targets = [
                'PLATINUM' => ['planogram' => 45, 'share' => 55],
                'GOLD' => ['planogram' => 30, 'share' => 50],
                'SILVER' => ['planogram' => 20, 'share' => 45],
                'BRONZE' => ['planogram' => 15, 'share' => 40],
            ];
            $t = $targets[$validated['tier']] ?? ['planogram' => 20, 'share' => 45];

            KpiTarget::create([
                'outlet_id' => $o->id,
                'month_year' => (int)date('Ym'),
                'target_planogram_facings' => $t['planogram'],
                'target_fair_share_percent' => $t['share'],
                'target_must_have_skus' => '["HEINEKEN_SILVER","HEINEKEN_ORIGINAL","TIGER_CRYSTAL","TIGER_REGULAR"]',
                'target_coolers_count' => 1,
            ]);

            return $o;
        });

        return $this->successResponse(new OutletResource($outlet), 'Thêm mới cửa hàng thành công!', 201);
    }

    /**
     * GET /api/v1/admin/outlets/{id} (READ)
     */
    public function show(string $id): JsonResponse
    {
        $outlet = Outlet::with(['kpiTargets', 'coolers'])->findOrFail($id);
        return $this->successResponse(new OutletResource($outlet), 'Lấy thông tin chi tiết cửa hàng thành công.');
    }

    /**
     * PUT /api/v1/admin/outlets/{id} (UPDATE)
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $outlet = Outlet::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:150',
            'account' => 'sometimes|required|string|max:50',
            'tier' => 'sometimes|required|in:PLATINUM,GOLD,SILVER,BRONZE,Platinum,Gold,Silver,Bronze',
            'segment' => 'sometimes|required|in:HYPER,SUPER,CVS,PROVISION,H&S,Mini',
            'address' => 'sometimes|required|string|max:255',
            'district' => 'sometimes|required|string|max:100',
            'province' => 'sometimes|required|string|max:100',
            'area_id' => 'sometimes|required|string|max:20',
            'latitude' => 'sometimes|required|numeric',
            'longitude' => 'sometimes|required|numeric',
            'is_active' => 'sometimes|boolean',
        ]);

        $outlet->update($validated);

        return $this->successResponse(new OutletResource($outlet), 'Cập nhật thông tin điểm bán thành công.');
    }

    /**
     * DELETE /api/v1/admin/outlets/{id} (DELETE)
     */
    public function destroy(string $id): JsonResponse
    {
        $outlet = Outlet::findOrFail($id);

        DB::transaction(function () use ($outlet) {
            $outlet->kpiTargets()->delete();
            $outlet->coolers()->delete();
            $outlet->toVisitPlans()->delete();
            $outlet->delete();
        });

        return $this->successResponse(null, "Đã xóa vĩnh viễn cửa hàng {$id} cùng dữ liệu liên quan.");
    }

    /**
     * GET /api/v1/admin/outlets/export-excel
     * Xuất file Excel (.xlsx) theo bộ lọc Tháng / Nhóm / Khu vực / Tỉnh-TP / Loại CH (vẫn xuất header khi 0 dòng)
     */
    public function exportExcel(Request $request)
    {
        $query = Outlet::query()->orderBy('id', 'asc');
        if ($request->filled('search')) {
            $s = trim((string)$request->input('search'));
            $query->where(fn($q) => $q->where('id', 'LIKE', "%{$s}%")->orWhere('name', 'LIKE', "%{$s}%")->orWhere('address', 'LIKE', "%{$s}%"));
        }
        if ($request->filled('account') && $request->input('account') !== 'ALL') {
            $query->where('account', 'LIKE', "%" . $request->input('account') . "%");
        }
        if ($request->filled('area_id') && $request->input('area_id') !== 'ALL') {
            $query->where('area_id', $request->input('area_id'));
        }
        if ($request->filled('province') && $request->input('province') !== 'ALL') {
            $query->where('province', 'LIKE', "%" . $request->input('province') . "%");
        }
        if ($request->filled('segment') && $request->input('segment') !== 'ALL') {
            $query->where('segment', $request->input('segment'));
        }
        if ($request->filled('tier') && $request->input('tier') !== 'ALL') {
            $query->where('tier', $request->input('tier'));
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $m = trim((string)$request->input('month'));
            $ymInt = (int)str_replace('-', '', $m);
            $query->where(function ($mq) use ($m, $ymInt) {
                $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                   ->orWhereHas('kpiTargets', fn($kq) => $kq->where('month_year', $ymInt));
            });
        }

        $rows = $query->get();
        $rowCount = $rows->count();

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Outlets');
        $sheet->fromArray([[
            'Mã cửa hàng', 'Tên cửa hàng', 'Nhóm/Chuỗi', 'Phân hạng (Tier)', 'Loại cửa hàng',
            'Khu vực', 'Tỉnh/Thành phố', 'Quận/Huyện', 'Địa chỉ', 'Latitude', 'Longitude', 'Ngày tạo'
        ]], null, 'A1');

        $r = 2;
        foreach ($rows as $o) {
            $sheet->fromArray([[
                $o->id, $o->name, $o->account, $o->tier, $o->segment,
                $o->area_id, $o->province, $o->district, $o->address,
                $o->latitude, $o->longitude, $o->created_at ? $o->created_at->format('Y-m-d H:i') : ''
            ]], null, 'A' . $r);
            $r++;
        }

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        $fileName = 'outlets_export_' . date('Y-m-d_His') . '.xlsx';
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }

    /**
     * POST /api/v1/admin/outlets/bulk-delete
     * Hỗ trợ 3 chế độ an toàn: SELECTED (tick chọn), FILTERED (lọc theo tháng/tỉnh/khu vực/loại/tier/nhóm/tìm mã), ALL + dry_run xem trước
     */
    public function bulkDelete(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'scope' => 'required|in:ALL,MONTH,FILTERED,SELECTED',
            'dry_run' => 'nullable|boolean',
            'ids' => 'nullable|array',
            'month' => 'nullable|string',
            'search' => 'nullable|string',
            'province' => 'nullable|string',
            'area_id' => 'nullable|string',
            'account' => 'nullable|string',
            'segment' => 'nullable|string',
            'tier' => 'nullable|string',
        ]);

        $query = Outlet::query();
        $scope = $validated['scope'];

        if ($scope === 'SELECTED') {
            $idsIn = array_values(array_filter($validated['ids'] ?? []));
            if (empty($idsIn)) {
                return $this->errorResponse('Vui lòng tick chọn ít nhất 1 cửa hàng cần xóa.', 422);
            }
            $query->whereIn('id', $idsIn);
        } elseif ($scope === 'FILTERED' || $scope === 'MONTH') {
            $hasAnyFilter = false;
            if (!empty($validated['search'])) {
                $s = trim($validated['search']);
                $query->where(fn($q) => $q->where('id', 'LIKE', "%{$s}%")->orWhere('name', 'LIKE', "%{$s}%")->orWhere('address', 'LIKE', "%{$s}%"));
                $hasAnyFilter = true;
            }
            if (!empty($validated['month']) && $validated['month'] !== 'ALL') {
                $m = trim($validated['month']);
                $ymInt = (int)str_replace('-', '', $m);
                $query->where(function ($mq) use ($m, $ymInt) {
                    $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                       ->orWhereHas('kpiTargets', fn($kq) => $kq->where('month_year', $ymInt));
                });
                $hasAnyFilter = true;
            }
            if (!empty($validated['province']) && $validated['province'] !== 'ALL') {
                $query->where('province', 'LIKE', '%' . trim($validated['province']) . '%');
                $hasAnyFilter = true;
            }
            if (!empty($validated['area_id']) && $validated['area_id'] !== 'ALL') {
                $query->where('area_id', $validated['area_id']);
                $hasAnyFilter = true;
            }
            if (!empty($validated['account']) && $validated['account'] !== 'ALL') {
                $query->where('account', 'LIKE', '%' . trim($validated['account']) . '%');
                $hasAnyFilter = true;
            }
            if (!empty($validated['segment']) && $validated['segment'] !== 'ALL') {
                $query->where('segment', $validated['segment']);
                $hasAnyFilter = true;
            }
            if (!empty($validated['tier']) && $validated['tier'] !== 'ALL') {
                $query->where('tier', $validated['tier']);
                $hasAnyFilter = true;
            }
            if (!$hasAnyFilter) {
                return $this->errorResponse('Vui lòng chọn ít nhất 1 điều kiện lọc (Tháng, Tỉnh, Khu vực, Loại CH, Tier hoặc Mã CH).', 422);
            }
        }

        if (!empty($validated['dry_run'])) {
            $matchedCount = (clone $query)->count();
            $samples = (clone $query)->limit(5)->get(['id', 'name', 'tier', 'province'])->map(fn($o) => [
                'id' => (string)$o->id,
                'label' => "{$o->id} — {$o->name}" . ($o->tier ? " ({$o->tier})" : '') . ($o->province ? " • {$o->province}" : ''),
            ])->values();
            return $this->successResponse([
                'matched_count' => $matchedCount,
                'sample_items' => $samples,
            ], "Tìm thấy {$matchedCount} cửa hàng khớp điều kiện.");
        }

        $deletedCount = DB::transaction(function () use ($query) {
            $ids = $query->pluck('id')->all();
            if (empty($ids)) return 0;

            $auditIds = DB::table('audits')->whereIn('outlet_id', $ids)->pluck('id')->all();
            if (!empty($auditIds)) {
                $photoIds = DB::table('audit_photos')->whereIn('audit_id', $auditIds)->pluck('id')->all();
                if (!empty($photoIds)) {
                    DB::table('ai_detected_items')->whereIn('photo_id', $photoIds)->delete();
                }
                DB::table('audit_photos')->whereIn('audit_id', $auditIds)->delete();
                DB::table('audit_results')->whereIn('audit_id', $auditIds)->delete();
                if (\Illuminate\Support\Facades\Schema::hasTable('disputes')) {
                    DB::table('disputes')->whereIn('audit_id', $auditIds)->delete();
                }
                DB::table('audits')->whereIn('id', $auditIds)->delete();
            }

            DB::table('audit_feedbacks')->whereIn('outlet_id', $ids)->delete();
            DB::table('tovisit_plans')->whereIn('outlet_id', $ids)->delete();
            DB::table('kpi_targets')->whereIn('outlet_id', $ids)->delete();
            DB::table('product_allocations')->whereIn('outlet_id', $ids)->delete();
            DB::table('store_assignments')->whereIn('outlet_id', $ids)->delete();
            DB::table('coolers')->whereIn('outlet_id', $ids)->delete();
            if (\Illuminate\Support\Facades\Schema::hasTable('kas_portal_audits')) {
                DB::table('kas_portal_audits')->whereIn('outlet_id', $ids)->delete();
            }
            return Outlet::whereIn('id', $ids)->delete();
        });

        \App\Services\ActivityLogger::log($request, 'BULK_DELETE', 'OUTLETS', $scope, "Xóa {$deletedCount} cửa hàng theo chế độ {$scope}.");

        $msg = $deletedCount > 0
            ? "Đã xóa sạch {$deletedCount} cửa hàng cùng dữ liệu liên quan."
            : "Không có dữ liệu cửa hàng nào khớp điều kiện đã chọn.";
        return $this->successResponse(['deleted_count' => $deletedCount], $msg);
    }

    /**
     * GET /api/v1/admin/outlets/template
     * Xuất file Excel rỗng chỉ gồm các cột template để nhập danh sách cửa hàng
     */
    public function downloadTemplate()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('sheet_1');
        $headers = [
            'Mã cửa hàng', 'Tên cửa hàng', 'Nhóm cửa hàng', 'Khu vực',
            'Tỉnh/Thành phố', 'Quận huyện', 'Tình trạng', 'Geo point', 'Địa chỉ', 'Điện thoại'
        ];
        $sheet->fromArray([$headers], null, 'A1');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'outlets_template.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
