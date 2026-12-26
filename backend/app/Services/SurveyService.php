<?php

namespace App\Services;

use App\Models\Audit;
use App\Models\AuditPhoto;
use App\Models\Outlet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class SurveyService
{
    protected KpiCalculationService $kpiCalculator;

    public function __construct(KpiCalculationService $kpiCalculator)
    {
        $this->kpiCalculator = $kpiCalculator;
    }

    /**
     * Tính khoảng cách Haversine giữa 2 tọa độ GPS (Đơn vị: Mét)
     */
    public function calculateDistance(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadius = 6371000; // Bán kính trái đất (mét)

        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
             cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
             sin($dLng / 2) * sin($dLng / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round($earthRadius * $c, 2);
    }

    /**
     * Bấm nút Check-in GPS tại điểm bán
     */
    public function checkin(string $outletId, string $merId, float $lat, float $lng, ?int $planId = null): array
    {
        $outlet = Outlet::findOrFail($outletId);

        // Tính khoảng cách độ lệch so với GPS chuẩn của cửa hàng
        $distance = $this->calculateDistance($lat, $lng, $outlet->latitude, $outlet->longitude);
        $isValidDistance = ($distance <= 200.0); // Quy chuẩn <= 200m

        $auditId = 'AUD_' . date('Ym') . '_' . strtoupper(Str::random(6));

        $audit = Audit::create([
            'id' => $auditId,
            'plan_id' => $planId,
            'outlet_id' => $outletId,
            'mer_id' => $merId,
            'audit_date' => now()->toDateString(),
            'checkin_time' => now(),
            'checkin_lat' => $lat,
            'checkin_lng' => $lng,
            'distance_meters' => $distance,
            'survey_status' => 'SUCCESS',
            'status' => 'DRAFT',
        ]);

        return [
            'audit_id' => $audit->id,
            'distance_meters' => $distance,
            'is_valid_distance' => $isValidDistance,
            'message' => $isValidDistance
                ? "Check-in GPS hợp lệ (Cách cửa hàng {$distance}m <= 200m)."
                : "Cảnh báo: Khoảng cách lệch {$distance}m vượt quá quy định 200m.",
        ];
    }

    /**
     * Tải lên hình ảnh hiện trường (Selfie, Tác phong, Mặt tiền, Bên trong, Kệ hàng)
     */
    public function uploadPhoto(string $auditId, $file, string $category): AuditPhoto
    {
        Audit::findOrFail($auditId);

        $path = $file->store("audits/{$auditId}", 'public');
        $photoUrl = Storage::url($path);

        return AuditPhoto::create([
            'id' => 'IMG_' . strtoupper(Str::random(10)),
            'audit_id' => $auditId,
            'photo_url' => $photoUrl,
            'photo_category' => strtoupper($category),
            'captured_at' => now(),
            'ai_processed' => false,
        ]);
    }

    /**
     * Tải lên file ghi âm đối thoại hiện trường (.mp3)
     */
    public function uploadAudio(string $auditId, $file): string
    {
        $audit = Audit::findOrFail($auditId);

        $path = $file->store("audits/{$auditId}/audio", 'public');
        $audioUrl = Storage::url($path);

        $audit->update([
            'audio_record_url' => $audioUrl,
        ]);

        return $audioUrl;
    }

    /**
     * Nộp toàn bộ phiếu khảo sát và tự động chạy tính điểm 4 chỉ số KPI
     */
    public function submitSurvey(string $auditId, array $surveyData): Audit
    {
        return DB::transaction(function () use ($auditId, $surveyData) {
            $audit = Audit::findOrFail($auditId);

            $surveyStatus = $surveyData['survey_status'] ?? 'SUCCESS';
            $faceScore = $surveyData['face_match_score'] ?? 72.0; // Mặc định điểm AI

            $audit->update([
                'checkout_time' => now(),
                'survey_status' => $surveyStatus,
                'face_match_score' => $faceScore,
                'status' => 'SUBMITTED',
            ]);

            // Tự động tính toán 4 chỉ số KPI cốt lõi
            $this->kpiCalculator->evaluateAuditKpis($audit, $surveyData);

            return $audit->load(['results', 'photos']);
        });
    }
}
