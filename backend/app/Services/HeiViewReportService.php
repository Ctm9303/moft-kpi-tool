<?php

namespace App\Services;

use App\Models\Audit;
use App\Models\Product;
use App\Models\KpiTarget;

class HeiViewReportService
{
    /**
     * Lấy báo cáo chi tiết dạng HeiView cho 1 phiên audit cụ thể
     * Cung cấp số liệu chính xác như giao diện (Actual 63, Target 45, Result 140%)
     */
    public function getHeiViewReport(string $auditId): array
    {
        $audit = Audit::with(['outlet', 'merchandiser', 'photos', 'results'])->findOrFail($auditId);

        $monthYear = (int)date('Ym', strtotime($audit->audit_date));
        $target = KpiTarget::where('month_year', $monthYear)
            ->where('outlet_id', $audit->outlet_id)
            ->first();

        $targetFacing = ($target && $target->target_planogram_facings > 0) ? (int)$target->target_planogram_facings : 0;

        // Lấy kết quả Planogram KPI
        $planoResult = $audit->results->firstWhere('kpi_type', 'PLANOGRAM');
        $actualFacing = $planoResult ? (int)$planoResult->actual_value : 0;
        $resultPercent = ($targetFacing > 0) ? round(($actualFacing / $targetFacing) * 100) : 0;

        // Danh mục bia HeiView MOFT kèm số facing mô phỏng chuẩn
        $products = Product::where('is_active', true)->get()->map(function ($p) {
            return [
                'sku_id' => $p->id,
                'product_name' => $p->product_name,
                'brand' => $p->brand,
                'group_code' => $p->group_code,
                'planogram_facings' => $p->default_facing,
            ];
        });

        return [
            'audit_summary' => [
                'audit_id' => $audit->id,
                'outlet_id' => $audit->outlet->id,
                'outlet_name' => $audit->outlet->name,
                'address' => $audit->outlet->address . ', ' . $audit->outlet->province,
                'segment' => $audit->outlet->segment,
                'tier' => $audit->outlet->tier,
                'mer_name' => $audit->merchandiser->full_name ?? 'N/A',
                'audit_date' => $audit->audit_date->format('d/m/Y'),
                'perfect_store' => ($targetFacing > 0 && $audit->results->where('is_passed', false)->count() === 0) ? '100% (ĐẠT CHUẨN)' : '0% (CHƯA CÓ TARGET)',
            ],
            'planogram_kpi' => [
                'actual' => $actualFacing,
                'target' => $targetFacing,
                'result_percent' => $resultPercent,
                'is_passed' => ($targetFacing > 0 && $actualFacing >= $targetFacing),
            ],
            'products_facing_list' => $products,
            'photos_gallery' => $audit->photos->map(fn($img) => [
                'id' => $img->id,
                'category' => $img->photo_category,
                'url' => $img->photo_url,
            ]),
            'kas_review' => [
                'status' => $audit->kas_review_status,
                'note' => $audit->kas_note,
                'evidence_url' => $audit->kas_evidence_url,
                'verified_by' => $audit->verified_by,
            ],
        ];
    }

    /**
     * Lấy dữ liệu tổng quan cho HeiView Dashboard
     */
    public function getDashboardSummary(): array
    {
        $totalAudits = Audit::count();
        $approvedAudits = Audit::where('status', 'APPROVED')->count();
        $submittedAudits = Audit::where('status', 'SUBMITTED')->count();

        return [
            'total_audited_outlets' => $totalAudits,
            'approved_count' => $approvedAudits,
            'submitted_pending_review' => $submittedAudits,
            'compliance_rate' => $totalAudits > 0 ? round(($approvedAudits / $totalAudits) * 100, 1) : 0.0,
        ];
    }
}
