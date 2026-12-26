<?php

namespace App\Services;

use App\Models\Audit;
use App\Models\AuditResult;
use App\Models\KpiTarget;

class KpiCalculationService
{
    /**
     * Tự động chấm điểm 4 chỉ số KPI cốt lõi của dự án MOFT
     */
    public function evaluateAuditKpis(Audit $audit, array $surveyData): array
    {
        // Lấy target tháng của cửa hàng
        $monthYear = (int)date('Ym', strtotime($audit->audit_date));
        $target = KpiTarget::where('month_year', $monthYear)
            ->where('outlet_id', $audit->outlet_id)
            ->first();

        $targetNnd = $target ? $target->target_nnd_skus : 4;
        $targetPlano = $target ? $target->target_planogram_facings : 45;
        $targetFs = $target ? $target->target_fair_share_pct : 60.00;

        AuditResult::where('audit_id', $audit->id)->delete();
        $results = [];

        // 1. KPI ATTENDANCE: Khoảng cách <= 200m VÀ điểm nhận diện khuôn mặt >= 70 điểm
        $attendancePassed = ($audit->distance_meters <= 200.0) && (($audit->face_match_score ?? 72) >= 70.0);
        $results[] = AuditResult::create([
            'audit_id' => $audit->id,
            'kpi_type' => 'ATTENDANCE',
            'target_value' => 200.0,
            'actual_value' => $audit->distance_meters,
            'is_passed' => $attendancePassed,
            'explanation' => $attendancePassed
                ? "Chấm công GPS hợp lệ ({$audit->distance_meters}m <= 200m), Selfie AI đạt {$audit->face_match_score} điểm."
                : "Rớt KPI Chấm công do lệch khoảng cách {$audit->distance_meters}m hoặc điểm selfie thấp.",
        ]);

        // 2. KPI NND: Độ phủ SKU bắt buộc có mặt
        $actualNnd = (int)($surveyData['nnd_available_skus'] ?? 4);
        $nndPassed = ($actualNnd >= $targetNnd);
        $results[] = AuditResult::create([
            'audit_id' => $audit->id,
            'kpi_type' => 'NND',
            'target_value' => $targetNnd,
            'actual_value' => $actualNnd,
            'is_passed' => $nndPassed,
            'explanation' => $nndPassed
                ? "Đủ độ phủ {$actualNnd}/{$targetNnd} SKU bia chủ lực (Heineken Silver, Tiger Crystal...)."
                : "Thiếu SKU bắt buộc (Chỉ có {$actualNnd}/{$targetNnd} SKU).",
        ]);

        // 3. KPI PLANOGRAM: Số mặt nhìn (Facings) trên kệ chuẩn
        $actualFacings = (int)($surveyData['total_planogram_facings'] ?? 63);
        $planoPassed = ($actualFacings >= $targetPlano);
        $planoRate = round(($actualFacings / max($targetPlano, 1)) * 100);
        $results[] = AuditResult::create([
            'audit_id' => $audit->id,
            'kpi_type' => 'PLANOGRAM',
            'target_value' => $targetPlano,
            'actual_value' => $actualFacings,
            'is_passed' => $planoPassed,
            'explanation' => $planoPassed
                ? "Đạt chuẩn Planogram {$actualFacings}/{$targetPlano} facings ({$planoRate}%)."
                : "Chưa đủ số facing chuẩn Planogram ({$actualFacings}/{$targetPlano} facings).",
        ]);

        // 4. KPI FAIR SHARE (% Thị phần kệ bia)
        $actualFsPct = (float)($surveyData['fair_share_pct'] ?? 65.0);
        $fsPassed = ($actualFsPct >= $targetFs);
        $results[] = AuditResult::create([
            'audit_id' => $audit->id,
            'kpi_type' => 'FAIR_SHARE',
            'target_value' => $targetFs,
            'actual_value' => $actualFsPct,
            'is_passed' => $fsPassed,
            'explanation' => $fsPassed
                ? "Tỷ lệ chiếm kệ đạt {$actualFsPct}% >= {$targetFs}% yêu cầu."
                : "Tỷ lệ chiếm kệ bia không đạt ({$actualFsPct}% < {$targetFs}%).",
        ]);

        return $results;
    }
}
