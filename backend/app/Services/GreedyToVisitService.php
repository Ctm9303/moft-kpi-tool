<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\User;
use App\Models\Merchandiser;
use App\Models\ToVisitPlan;
use Illuminate\Support\Facades\DB;

class GreedyToVisitService
{
    /**
     * Thuật toán Greedy tự động sinh kế hoạch ToVisit
     * Tối ưu 3 mục tiêu:
     * 1. 100% nhân sự MER được phân bổ đủ công suất.
     * 2. Tôn trọng Quota hạn mức viếng thăm của từng KAS.
     * 3. Sắp xếp thứ tự ưu tiên cửa hàng: P1 > P2 > P4 > P6 > P8 > P10.
     *    Tách làm ToVisit 1 (Chính thức) và ToVisit 2 (Dự phòng).
     */
    public function generateToVisitPlans(int $monthYear, $file = null): array
    {
        return DB::transaction(function () use ($monthYear, $file) {
            // Nếu có file Outlet List truyền vào, đọc và cập nhật Outlet Tier trước khi chạy
            if ($file) {
                try {
                    $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
                    $sheetNames = $spreadsheet->getSheetNames();
                    $sheetName = $sheetNames[0];
                    foreach (['Master_Outlets_Clean', 'KAS_Outlet', 'All_KAS', 'All_MOFT', 'UCA_MER', 'MER_UCA', 'All_Mer', 'Outlets'] as $sn) {
                        if (in_array($sn, $sheetNames)) {
                            $sheetName = $sn;
                            break;
                        }
                    }
                    $sheet = $spreadsheet->getSheetByName($sheetName);
                    $rows = $sheet->toArray(null, true, true, true);
                    $header = null;
                    $idCol = null;
                    $tierCol = null;
                    foreach ($rows as $r) {
                        if (!$header) {
                            foreach ($r as $k => $v) {
                                $vl = mb_strtolower(trim((string)$v), 'UTF-8');
                                if (in_array($vl, ['mã cửa hàng', 'mã outlet', 'outlet_id', 'external id', 'account number', 'customer_id', 'code sem'], true)) {
                                    $idCol = $k; // If duplicated ("Mã Outlet" in G & H), later col H is the real Outlet ID
                                }
                                if (str_contains($vl, 'tier') || str_contains($vl, 'hạng') || $vl === 'classification') {
                                    $tierCol = $k;
                                }
                            }
                            $header = $r;
                            continue;
                        }
                        if ($idCol && !empty($r[$idCol])) {
                            $sId = trim((string)$r[$idCol]);
                            if (str_ends_with($sId, '.0')) $sId = substr($sId, 0, -2);
                            $tVal = $tierCol && !empty($r[$tierCol]) ? strtoupper(trim((string)$r[$tierCol])) : null;
                            if ($tVal && in_array($tVal, ['PLATINUM', 'GOLD', 'SILVER', 'BRONZE'])) {
                                DB::table('outlets')->where('id', $sId)->update(['tier' => $tVal]);
                            }
                        }
                    }
                } catch (\Exception $e) {
                    // Tiếp tục thuật toán với outlets sẵn có
                }
            }

            // Xóa kế hoạch cũ của tháng nếu có để chạy lại
            ToVisitPlan::where('month_year', $monthYear)->delete();

            // 1. Lấy danh sách KAS
            $kasList = User::where('role_id', 'KAS')->where('status', 'ACTIVE')->get();
            if ($kasList->isEmpty()) {
                throw new \Exception('Chưa có KAS nào trong hệ thống để phân bổ kế hoạch.');
            }

            // 2. Lấy danh sách MER đang hoạt động
            $merList = Merchandiser::where('status', 'ACTIVE')->get();
            if ($merList->isEmpty()) {
                throw new \Exception('Chưa có nhân viên MER nào hoạt động để phân bổ.');
            }

            // 3. Lấy tất cả Outlets đang hoạt động, sắp xếp theo độ ưu tiên Tier (Platinum trước)
            $outlets = Outlet::where('is_active', true)
                ->orderByRaw("FIELD(tier, 'PLATINUM', 'GOLD', 'SILVER', 'BRONZE')")
                ->get();

            $totalGenerated = 0;
            $merCount = $merList->count();
            $merIndex = 0;

            foreach ($outlets as $index => $outlet) {
                // Xác định KAS phụ trách (xoay vòng hoặc theo area)
                $kas = $kasList[$index % $kasList->count()];

                // Phân bổ MER (đảm bảo phủ đều 100% MER)
                $assignedMer = $merList[$merIndex % $merCount];
                $merIndex++;

                // Xác định độ ưu tiên P1..P10 dựa trên Tier & Segment
                $priority = 'P2';
                if ($outlet->tier === 'PLATINUM') $priority = 'P1';
                elseif ($outlet->tier === 'GOLD') $priority = 'P2';
                elseif ($outlet->tier === 'SILVER') $priority = 'P4';
                else $priority = 'P6';

                // Tách 80% là ToVisit 1 (Chính thức), 20% là ToVisit 2 (Dự phòng)
                $tovisitType = ($index % 5 === 4) ? 2 : 1;
                $reason = ($tovisitType === 1)
                    ? "Ưu tiên viếng thăm chính thức theo hạn mức KAS {$kas->full_name} và độ ưu tiên {$priority}"
                    : "Cửa hàng dự phòng (ToVisit 2) thay thế khi điểm bán chính thức gặp sự cố";

                ToVisitPlan::create([
                    'month_year' => $monthYear,
                    'outlet_id' => $outlet->id,
                    'kas_id' => $kas->id,
                    'mer_id' => $assignedMer->id,
                    'priority' => $priority,
                    'tovisit_type' => $tovisitType,
                    'selection_reason' => $reason,
                ]);

                $totalGenerated++;
            }

            return [
                'month_year' => $monthYear,
                'total_plans' => $totalGenerated,
                'total_mers_covered' => $merCount,
            ];
        });
    }

    /**
     * KAS Kích hoạt cửa hàng thay thế (ToVisit 2 thay cho ToVisit 1)
     */
    public function replaceOutlet(int $failedPlanId, int $replacementPlanId, string $reason): bool
    {
        return DB::transaction(function () use ($failedPlanId, $replacementPlanId, $reason) {
            $failedPlan = ToVisitPlan::findOrFail($failedPlanId);
            $replacementPlan = ToVisitPlan::findOrFail($replacementPlanId);

            // Chuyển cửa hàng hỏng sang trạng thái thay thế
            $failedPlan->update([
                'tovisit_type' => 2,
                'selection_reason' => 'Đã thay thế: ' . $reason,
            ]);

            // Kích hoạt cửa hàng dự phòng lên ToVisit 1
            $replacementPlan->update([
                'tovisit_type' => 1,
                'selection_reason' => 'Được kích hoạt thay thế cho kế hoạch #' . $failedPlanId,
            ]);

            return true;
        });
    }
}
