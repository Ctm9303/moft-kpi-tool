<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Models\KpiTarget;
use App\Models\Outlet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TargetController extends BaseApiController
{
    /**
     * GET /api/v1/admin/targets
     * Lấy danh sách Target KPI của các cửa hàng
     */
    public function index(Request $request): JsonResponse
    {
        $query = KpiTarget::with('outlet')->orderBy('outlet_id', 'asc');

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->where('outlet_id', 'LIKE', "%{$s}%")
                ->orWhereHas('outlet', function ($oq) use ($s) {
                    $oq->where('name', 'LIKE', "%{$s}%");
                });
        }

        if ($request->filled('month_year')) {
            $query->where('month_year', (int)$request->input('month_year'));
        }

        $perPage = (int)$request->input('per_page', 25);
        $targets = $query->paginate($perPage);

        $summary = [
            'total_targets' => KpiTarget::count(),
            'avg_planogram' => round((float)KpiTarget::avg('target_planogram_facings'), 1),
            'avg_fair_share' => round((float)KpiTarget::avg('target_fair_share_pct'), 1),
            'total_nnd_rules' => DB::table('nnd_targets')->count(),
        ];

        return $this->successResponse([
            'targets' => $targets,
            'summary' => $summary,
        ], 'Lấy danh sách Target thành công.');
    }

    /**
     * GET /api/v1/admin/targets/nnd
     */
    public function getNndTargets(Request $request): JsonResponse
    {
        $query = DB::table('nnd_targets')->orderBy('id', 'desc');

        if ($request->filled('province')) {
            $query->where('province', $request->input('province'));
        }
        if ($request->filled('account')) {
            $query->where('account', $request->input('account'));
        }
        if ($request->filled('tier')) {
            $query->where('tier', $request->input('tier'));
        }

        $items = $query->paginate((int)$request->input('per_page', 50));
        return $this->successResponse($items, 'Lấy danh mục Target NND thành công.');
    }

    /**
     * POST /api/v1/admin/targets/import-all-kpi
     * File có cấu trúc: Store code, Year, Month, FS, FS 2, FS 3, Planogram
     */
    public function importAllKpi(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'nullable|file',
            'csv_text' => 'nullable|string',
        ]);

        $rows = [];
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $ext = strtolower($file->getClientOriginalExtension());
            if ($ext === 'csv' || $ext === 'txt') {
                $content = file_get_contents($file->getRealPath());
                $rows = $this->parseCsv($content);
            } else {
                // xlsx parse
                $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
                $sheet = $spreadsheet->getActiveSheet();
                $rows = $sheet->toArray(null, true, true, true);
            }
        } elseif ($request->filled('csv_text')) {
            $rows = $this->parseCsv($request->input('csv_text'));
        } else {
            return $this->errorResponse('Vui lòng chọn file hoặc nhập dữ liệu All-KPI.', 422);
        }

        $batch = [];
        $header = null;
        $count = 0;

        foreach ($rows as $r) {
            $vals = array_values(is_array($r) ? $r : str_getcsv($r));
            if (empty($vals) || empty($vals[0])) continue;

            $firstCell = trim((string)$vals[0]);
            if (stripos($firstCell, 'Store code') !== false || stripos($firstCell, 'Store') !== false || stripos($firstCell, 'Mã') !== false) {
                $header = $vals;
                continue;
            }

            $storeCode = $firstCell;
            $year = isset($vals[1]) ? (int)$vals[1] : 2026;
            $month = isset($vals[2]) ? (int)$vals[2] : 9;
            $monthYear = $year * 100 + $month;

            $fs = isset($vals[3]) && is_numeric(trim($vals[3])) ? (float)trim($vals[3]) : 50.0;
            $fs2 = isset($vals[4]) && is_numeric(trim($vals[4])) ? (float)trim($vals[4]) : null;
            $fs3 = isset($vals[5]) && is_numeric(trim($vals[5])) ? (float)trim($vals[5]) : null;
            $planogram = isset($vals[6]) && is_numeric(trim($vals[6])) ? (int)trim($vals[6]) : 45;

            $batch[] = [
                'month_year' => $monthYear,
                'outlet_id' => $storeCode,
                'target_planogram_facings' => $planogram,
                'target_fair_share_pct' => $fs,
                'fs_2' => $fs2,
                'fs_3' => $fs3,
                'target_nnd_skus' => 4,
            ];
            $count++;
        }

        if (!empty($batch)) {
            $chunks = array_chunk($batch, 500);
            foreach ($chunks as $chunk) {
                KpiTarget::upsert(
                    $chunk,
                    ['month_year', 'outlet_id'],
                    ['target_planogram_facings', 'target_fair_share_pct', 'fs_2', 'fs_3']
                );
            }
        }

        return $this->successResponse([
            'imported_count' => $count,
        ], "Đã nạp thành công {$count} bản ghi Target All-KPI vào MySQL.");
    }

    /**
     * POST /api/v1/admin/targets/import-nnd
     * File có cấu trúc: Year,Month,Province Special,Province,Segment,Group,Sub group,Account,Store Segment,Product code,Target,Can,Pack,Carton
     */
    public function importNnd(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'nullable|file',
            'csv_text' => 'nullable|string',
        ]);

        $rows = [];
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $ext = strtolower($file->getClientOriginalExtension());
            if ($ext === 'csv' || $ext === 'txt') {
                $content = file_get_contents($file->getRealPath());
                $rows = $this->parseCsv($content);
            } else {
                $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
                $sheet = $spreadsheet->getActiveSheet();
                $rows = $sheet->toArray(null, true, true, true);
            }
        } elseif ($request->filled('csv_text')) {
            $rows = $this->parseCsv($request->input('csv_text'));
        } else {
            return $this->errorResponse('Vui lòng chọn file hoặc nhập dữ liệu Target NND.', 422);
        }

        $batch = [];
        $count = 0;

        foreach ($rows as $r) {
            $vals = array_values(is_array($r) ? $r : str_getcsv($r));
            if (empty($vals) || empty($vals[0])) continue;

            $firstCell = trim((string)$vals[0]);
            if (stripos($firstCell, 'Year') !== false || stripos($firstCell, 'Năm') !== false) {
                continue;
            }

            $year = (int)$firstCell;
            $month = isset($vals[1]) ? (int)$vals[1] : 9;
            $specialProvince = isset($vals[2]) ? (int)$vals[2] : 0;
            $province = isset($vals[3]) ? trim($vals[3]) : 'GHCM';
            $segment = isset($vals[4]) ? trim($vals[4]) : 'H&S';
            $groupName = isset($vals[5]) ? trim($vals[5]) : null;
            $subGroup = isset($vals[6]) ? trim($vals[6]) : null;
            $account = isset($vals[7]) ? trim($vals[7]) : 'CO.OPMART';
            $tier = isset($vals[8]) ? trim($vals[8]) : 'Gold';
            $productCode = isset($vals[9]) ? trim($vals[9]) : '';
            $target = isset($vals[10]) && is_numeric(trim($vals[10])) ? (int)trim($vals[10]) : 1;
            $can = !empty($vals[11]) ? 1 : 0;
            $pack = !empty($vals[12]) ? 1 : 0;
            $carton = !empty($vals[13]) ? 1 : 0;

            if (empty($productCode)) continue;

            $batch[] = [
                'year' => $year,
                'month' => $month,
                'special_province' => $specialProvince,
                'province' => $province,
                'segment' => $segment,
                'group_name' => $groupName,
                'sub_group' => $subGroup,
                'account' => $account,
                'tier' => $tier,
                'product_code' => $productCode,
                'target_qty' => $target,
                'has_can' => $can,
                'has_pack' => $pack,
                'has_carton' => $carton,
            ];
            $count++;
        }

        if (!empty($batch)) {
            $chunks = array_chunk($batch, 500);
            foreach ($chunks as $chunk) {
                DB::table('nnd_targets')->insert($chunk);
            }
        }

        return $this->successResponse([
            'imported_count' => $count,
        ], "Đã nạp thành công {$count} bản ghi Target NND vào cơ sở dữ liệu.");
    }

    /**
     * POST /api/v1/admin/targets/auto-allocate
     * Tự động phân bổ chỉ tiêu All-KPI (FS, Planogram, NND) cho toàn bộ cửa hàng.
     * Quy tắc:
     * - Nếu cửa hàng đã có target tháng này: Giữ nguyên (không ghi đè).
     * - Nếu cửa hàng chưa có target: Nạp FS từ 2026_FS.xlsx (hoặc file tải lên) và Planogram từ file Outlet List / phân hạng.
     */
    public function autoAllocate(Request $request): JsonResponse
    {
        $monthYear = (int)$request->input('month_year', 202611);

        // 1. Đọc dữ liệu Target FS từ file upload hoặc file có sẵn trong thư mục dự án
        $fsMap = [];
        $fsFilePath = null;

        if ($request->hasFile('file_fs')) {
            $fsFilePath = $request->file('file_fs')->getRealPath();
        } elseif ($request->hasFile('file')) {
            $fsFilePath = $request->file('file')->getRealPath();
        } else {
            $candidates = [
                base_path('2026_FS.xlsx'),
                base_path('../2026_FS.xlsx'),
                'C:/Users/ctmde/OneDrive/Desktop/Duan/2026_FS.xlsx',
            ];
            foreach ($candidates as $c) {
                if (file_exists($c)) {
                    $fsFilePath = $c;
                    break;
                }
            }
        }

        if ($fsFilePath) {
            try {
                $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($fsFilePath);
                $sheet = $spreadsheet->getActiveSheet();
                $rows = $sheet->toArray(null, true, true, true);

                $header = null;
                $storeCodeCol = 'D'; // Mặc định cột Account Number là D
                $fsCol = 'F';        // Mặc định cột Target FS là F

                foreach ($rows as $r) {
                    if (!$header) {
                        // Tìm vị trí cột
                        foreach ($r as $colKey => $cellVal) {
                            $cellVal = strtolower(trim((string)$cellVal));
                            if (str_contains($cellVal, 'account number') || str_contains($cellVal, 'mã') || str_contains($cellVal, 'store code')) {
                                $storeCodeCol = $colKey;
                            }
                            if (str_contains($cellVal, 'fs') || str_contains($cellVal, 'fair share')) {
                                $fsCol = $colKey;
                            }
                        }
                        $header = $r;
                        continue;
                    }

                    $sCode = trim((string)($r[$storeCodeCol] ?? ''));
                    if (str_ends_with($sCode, '.0')) {
                        $sCode = substr($sCode, 0, -2);
                    }
                    $fsVal = $r[$fsCol] ?? null;

                    if (!empty($sCode) && is_numeric($fsVal)) {
                        $f = (float)$fsVal;
                        // Nếu lưu dạng thập phân (ví dụ 0.28, 0.5) thì đổi sang phần trăm (28.0, 50.0)
                        if ($f > 0 && $f <= 1.0) {
                            $f = $f * 100.0;
                        }
                        $fsMap[$sCode] = $f;
                    }
                }
            } catch (\Exception $e) {
                // Log and continue with default tier targets
            }
        }

        // 2. Đọc file Outlet List nếu có gửi kèm để lấy cột Planogram
        $planoMap = [];
        if ($request->hasFile('file_outlet')) {
            try {
                $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($request->file('file_outlet')->getRealPath());
                $sheet = $spreadsheet->getActiveSheet();
                $rows = $sheet->toArray(null, true, true, true);
                $planoCol = null;
                $codeCol = null;

                foreach ($rows as $r) {
                    if (!$planoCol) {
                        foreach ($r as $colKey => $cellVal) {
                            $valLower = strtolower(trim((string)$cellVal));
                            if (str_contains($valLower, 'mã') || str_contains($valLower, 'outlet_id') || str_contains($valLower, 'store')) {
                                $codeCol = $colKey;
                            }
                            if (str_contains($valLower, 'planogram') || str_contains($valLower, 'plano')) {
                                $planoCol = $colKey;
                            }
                        }
                        continue;
                    }

                    $oCode = trim((string)($r[$codeCol] ?? ''));
                    if (str_ends_with($oCode, '.0')) $oCode = substr($oCode, 0, -2);
                    $pVal = $r[$planoCol] ?? null;
                    if (!empty($oCode) && is_numeric($pVal)) {
                        $planoMap[$oCode] = (int)$pVal;
                    }
                }
            } catch (\Exception $e) {
                // Ignore and use defaults
            }
        }

        // 3. Lấy tất cả outlets và target hiện có của tháng
        $outlets = DB::table('outlets')->get();
        $existingTargets = DB::table('kpi_targets')
            ->where('month_year', $monthYear)
            ->pluck('outlet_id')
            ->toArray();
        $existingSet = array_flip($existingTargets);

        $defaultTierTargets = [
            'PLATINUM' => ['planogram' => 45, 'share' => 55.0],
            'GOLD'     => ['planogram' => 30, 'share' => 50.0],
            'SILVER'   => ['planogram' => 20, 'share' => 45.0],
            'BRONZE'   => ['planogram' => 15, 'share' => 40.0],
        ];

        $batch = [];
        $createdCount = 0;
        $skippedCount = 0;
        $now = now();

        foreach ($outlets as $o) {
            // Nếu đã có target tháng này: Giữ nguyên theo yêu cầu
            if (isset($existingSet[$o->id])) {
                $skippedCount++;
                continue;
            }

            $tierKey = strtoupper(trim((string)$o->tier));
            $tierDef = $defaultTierTargets[$tierKey] ?? ['planogram' => 20, 'share' => 45.0];

            $fs = $fsMap[$o->id] ?? $tierDef['share'];
            $planogram = $planoMap[$o->id] ?? $tierDef['planogram'];

            $batch[] = [
                'month_year' => $monthYear,
                'outlet_id' => $o->id,
                'target_nnd_skus' => 4,
                'target_planogram_facings' => $planogram,
                'target_fair_share_pct' => $fs,
                'fs_2' => 0,
                'fs_3' => 0,
                'created_at' => $now,
            ];
            $createdCount++;

            if (count($batch) >= 500) {
                DB::table('kpi_targets')->insert($batch);
                $batch = [];
            }
        }

        if (!empty($batch)) {
            DB::table('kpi_targets')->insert($batch);
        }

        $totalTargets = DB::table('kpi_targets')->where('month_year', $monthYear)->count();

        return $this->successResponse([
            'month_year' => $monthYear,
            'created_count' => $createdCount,
            'kept_existing_count' => $skippedCount,
            'total_targets' => $totalTargets,
            'fs_source' => $fsFilePath ? basename($fsFilePath) : 'Default Tier Model',
        ], "Tự động phân bổ thành công chỉ tiêu All-KPI cho {$createdCount} cửa hàng (Đã giữ nguyên {$skippedCount} cửa hàng đã có). Tổng target hiện có: {$totalTargets}.");
    }

    private function parseCsv(string $content): array
    {
        $lines = preg_split("/\r\n|\n|\r/", trim($content));
        $rows = [];
        foreach ($lines as $line) {
            if (trim($line) !== '') {
                $rows[] = str_getcsv($line);
            }
        }
        return $rows;
    }
}
