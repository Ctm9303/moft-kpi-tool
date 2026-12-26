<?php
ini_set('memory_limit', '1024M');
set_time_limit(300);

require 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/vendor/autoload.php';
$app = require_once 'C:/Users/ctmde/OneDrive/Desktop/Duan/backend/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Maatwebsite\Excel\Facades\Excel;
use Maatwebsite\Excel\Concerns\ToArray;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use App\Models\Outlet;
use App\Models\KpiTarget;
use Illuminate\Support\Facades\DB;

class FastOutletsImport implements ToArray, WithHeadingRow
{
    protected int $monthYear;
    public int $rowCount = 0;

    public function __construct(int $monthYear)
    {
        $this->monthYear = $monthYear;
    }

    public function array(array $rows)
    {
        $now = now();
        $outletsBatch = [];
        $kpiBatch = [];

        foreach ($rows as $row) {
            $outletId = $row['ma_cua_hang'] 
                ?? $row['ma_outlet'] 
                ?? $row['ma_outlet2'] 
                ?? $row['outlet_id'] 
                ?? $row['id'] 
                ?? null;

            if (empty($outletId)) continue;
            $outletId = trim((string)$outletId);
            if ($outletId === '' || strtolower($outletId) === 'null' || strtolower($outletId) === 'none') continue;

            $name = trim((string)($row['ten_cua_hang'] ?? $row['ten_outlet'] ?? $row['outlet_name'] ?? $row['name'] ?? 'Điểm bán lẻ MOFT'));

            $rawAccount = trim((string)($row['loai_outlet'] ?? $row['chuoi_account'] ?? $row['chuoi'] ?? $row['account'] ?? 'COOPMART'));
            $accUpper = strtoupper($rawAccount);
            if ($accUpper === 'SGC') {
                $account = stripos($name, 'xtra') !== false ? 'COOPXTRA' : 'CO.OPMART';
            } elseif ($accUpper === 'COOPMART' || $accUpper === 'COOP') {
                $account = 'CO.OPMART';
            } elseif (str_starts_with($accUpper, 'WIN+') || str_starts_with($accUpper, 'WINLIFE') || str_starts_with($accUpper, 'W1-') || str_starts_with($accUpper, 'W4-')) {
                $account = 'WIN+';
            } elseif ($accUpper === 'WM' || $accUpper === 'WINMART') {
                $account = 'WINMART';
            } elseif (empty($accUpper) || $accUpper === 'OTHERS') {
                $account = 'Others';
            } else {
                $account = $rawAccount;
            }

            $tier = trim((string)($row['phan_hang'] ?? $row['tier'] ?? 'Silver'));
            if (empty($tier)) $tier = 'Silver';

            $rawSeg = strtolower(trim((string)($row['nhom_cua_hang'] ?? $row['kenh'] ?? $row['segment'] ?? $row['outlet_type_name'] ?? 'Mini')));
            if (str_contains($rawSeg, 'super') || str_contains($rawSeg, 'hyper') || $rawSeg === 'h&s') {
                $segment = 'H&S';
            } elseif (str_contains($rawSeg, 'cvs')) {
                $segment = 'CVS';
            } else {
                $segment = 'Mini';
            }

            $address = $row['dia_chi_diem_ban'] ?? $row['dia_chi'] ?? $row['address'] ?? null;
            $ward = $row['quan_huyen'] ?? $row['wardname'] ?? $row['ward_name'] ?? $row['ward'] ?? null;
            $district = $row['district'] ?? $row['quan_huyen'] ?? null;
            $province = $row['tinhthanh_pho'] ?? $row['tinh_thanh_pho'] ?? $row['provincename'] ?? $row['province_name'] ?? $row['province'] ?? 'Thành phố Hồ Chí Minh';
            $areaId = $row['area'] ?? $row['area_id'] ?? $row['vung'] ?? 'MF2';

            $lat = 10.7768;
            $lng = 106.7008;
            $geoPoint = $row['geo_point'] ?? $row['toa_do_gps'] ?? null;
            if (!empty($geoPoint) && str_contains($geoPoint, ',')) {
                $parts = explode(',', $geoPoint);
                $lat = (float)trim(str_replace(['"', "'"], '', $parts[0]));
                $lng = (float)trim(str_replace(['"', "'"], '', $parts[1]));
            } else {
                if (isset($row['latitude']) || isset($row['lat'])) $lat = (float)($row['latitude'] ?? $row['lat']);
                if (isset($row['longitude']) || isset($row['lng'])) $lng = (float)($row['longitude'] ?? $row['lng']);
            }

            $specialProvince = 0;
            if (isset($row['special_province']) || isset($row['special_prov'])) {
                $specialProvince = (int)($row['special_province'] ?? $row['special_prov']);
            } else {
                $pLower = mb_strtolower($province, 'UTF-8');
                if (str_contains($pLower, 'hà nội') || str_contains($pLower, 'hải phòng') || str_contains($pLower, 'đà nẵng') || str_contains($pLower, 'khánh hòa') || str_contains($pLower, 'phú yên')) {
                    $specialProvince = 1;
                }
            }

            $outletsBatch[$outletId] = [
                'id' => $outletId,
                'name' => $name,
                'account' => $account,
                'tier' => $tier,
                'segment' => $segment,
                'address' => $address,
                'ward' => $ward,
                'district' => $district,
                'province' => $province,
                'area_id' => $areaId,
                'special_province' => $specialProvince,
                'latitude' => $lat,
                'longitude' => $lng,
                'is_active' => 1,
            ];

            $targetFacing = ($segment === 'H&S') ? 60 : (($segment === 'Mini') ? 35 : 20);
            $kpiBatch[] = [
                'month_year' => $this->monthYear,
                'outlet_id' => $outletId,
                'target_nnd_skus' => 4,
                'target_planogram_facings' => $targetFacing,
                'target_fair_share_pct' => 60.00,
            ];
        }

        // Fast batch upsert in chunks of 500
        $chunksOutlets = array_chunk(array_values($outletsBatch), 500);
        foreach ($chunksOutlets as $chunk) {
            Outlet::upsert($chunk, ['id'], ['name', 'account', 'tier', 'segment', 'address', 'ward', 'district', 'province', 'area_id', 'special_province', 'latitude', 'longitude', 'is_active']);
        }

        $chunksKpi = array_chunk($kpiBatch, 500);
        foreach ($chunksKpi as $chunk) {
            KpiTarget::upsert($chunk, ['month_year', 'outlet_id'], ['target_nnd_skus', 'target_planogram_facings', 'target_fair_share_pct']);
        }

        $this->rowCount = count($outletsBatch);
    }
}

// Wrapper to only read the first sheet or UCA_MER
class MultiSheetWrapper implements WithMultipleSheets
{
    protected int $monthYear;
    public FastOutletsImport $import;

    public function __construct(int $monthYear)
    {
        $this->monthYear = $monthYear;
        $this->import = new FastOutletsImport($monthYear);
    }

    public function sheets(): array
    {
        return [
            0 => $this->import, // Only read Sheet 0
        ];
    }
}

$start = microtime(true);
$excelPath = 'C:/Users/ctmde/.gemini/antigravity/brain/79d23237-0d85-43b2-9d57-c3987f3abf1c/.user_uploaded/media_1794399873387_c4125614.xlsx';
$wrapper = new MultiSheetWrapper(202611);
Excel::import($wrapper, $excelPath);

$duration = round(microtime(true) - $start, 2);
echo "SUCCESS: Imported {$wrapper->import->rowCount} outlets in {$duration} seconds!\n";
echo "Total outlets now in MySQL: " . Outlet::count() . "\n";
