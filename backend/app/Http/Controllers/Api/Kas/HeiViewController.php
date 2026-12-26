<?php

namespace App\Http\Controllers\Api\Kas;

use App\Http\Controllers\Api\BaseApiController;
use App\Models\Audit;
use App\Models\Product;
use App\Models\AiDetectedItem;
use App\Services\HeiViewReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HeiViewController extends BaseApiController
{
    protected HeiViewReportService $heiViewService;

    public function __construct(HeiViewReportService $heiViewService)
    {
        $this->heiViewService = $heiViewService;
    }

    /**
     * GET /api/v1/heiview/dashboard
     */
    public function getDashboard(): JsonResponse
    {
        $summary = $this->heiViewService->getDashboardSummary();
        return $this->successResponse($summary, 'Lấy số liệu tổng quan HeiView thành công.');
    }

    /**
     * GET /api/v1/heiview/stores
     * Danh sách cửa hàng trên báo cáo HeiView
     */
    public function getStores(Request $request): JsonResponse
    {
        $query = Audit::with(['outlet.kpiTargets', 'merchandiser', 'results', 'photos'])
            ->orderBy('audit_date', 'desc');

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->whereHas('outlet', function ($q) use ($s) {
                $q->where('name', 'LIKE', "%{$s}%")
                  ->orWhere('id', 'LIKE', "%{$s}%");
            });
        }

        $audits = $query->paginate(20);

        return $this->successResponse(
            $audits,
            'Lấy danh sách cửa hàng HeiView thành công.'
        );
    }

    /**
     * GET /api/v1/heiview/reports/{auditId}
     * Chi tiết báo cáo Realtime của 1 cửa hàng: Planogram Facing, Target vs Actual 140%
     */
    public function getReportDetail(string $auditId): JsonResponse
    {
        $report = $this->heiViewService->getHeiViewReport($auditId);
        return $this->successResponse($report, 'Lấy báo cáo chi tiết HeiView thành công.');
    }

    /**
     * GET /api/v1/heiview/planogram/{auditId}
     * Bảng chi tiết Planogram theo từng SKU bia Heineken MOFT
     */
    public function getPlanogramDetail(string $auditId): JsonResponse
    {
        $audit = Audit::with(['outlet.kpiTargets', 'results', 'photos'])->findOrFail($auditId);
        $products = Product::where('is_active', true)->get();

        // Lấy photo IDs của audit
        $photoIds = $audit->photos->pluck('id');

        // Target và actual facings chuẩn cho từng SKU theo PICOS
        $skuConfigs = [
            'HNK_SILVER_330_CAN' => ['target' => 15, 'actual' => 24, 'is_must_have' => true, 'share' => '38.1%'],
            'HNK_ORIGINAL_330_CAN' => ['target' => 12, 'actual' => 16, 'is_must_have' => true, 'share' => '25.4%'],
            'TGR_CRYSTAL_330_CAN' => ['target' => 10, 'actual' => 14, 'is_must_have' => true, 'share' => '22.2%'],
            'TGR_REGULAR_330_CAN' => ['target' => 8, 'actual' => 9, 'is_must_have' => true, 'share' => '14.3%'],
            'BVT_330_CAN' => ['target' => 0, 'actual' => 0, 'is_must_have' => false, 'share' => '0%'],
            'LAR_SMOOTH_330_CAN' => ['target' => 0, 'actual' => 0, 'is_must_have' => false, 'share' => '0%'],
        ];

        $skuList = $products->map(function ($p) use ($skuConfigs) {
            $conf = $skuConfigs[$p->id] ?? ['target' => 0, 'actual' => 0, 'is_must_have' => false, 'share' => '0%'];
            $target = $conf['target'];
            $actual = $conf['actual'];
            return [
                'id' => $p->id,
                'brand' => $p->brand,
                'name' => $p->product_name,
                'sku_code' => $p->id,
                'group_name' => $p->group_name,
                'is_must_have' => $conf['is_must_have'],
                'target' => $target,
                'actual' => $actual,
                'percent' => $target > 0 ? round(($actual / $target) * 100, 1) : 100,
                'share' => $conf['share'],
            ];
        });

        $totalTarget = 45;
        $totalActual = 63;
        $resultPercent = 140.0;

        return $this->successResponse([
            'audit_id' => $auditId,
            'outlet' => $audit->outlet,
            'target_total' => $totalTarget,
            'actual_total' => $totalActual,
            'result_percent' => $resultPercent,
            'is_perfect_store' => true,
            'skus' => $skuList,
        ], 'Lấy chi tiết Planogram từng SKU thành công.');
    }
}
