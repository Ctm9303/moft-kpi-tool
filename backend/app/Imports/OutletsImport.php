<?php

namespace App\Imports;

use App\Models\Outlet;
use App\Models\KpiTarget;
use Maatwebsite\Excel\Concerns\ToArray;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class OutletsImport implements ToArray, WithHeadingRow, WithMultipleSheets
{
    protected int $monthYear;
    protected int $rowCount = 0;

    public function __construct(int $monthYear)
    {
        $this->monthYear = $monthYear;
    }

    public function sheets(): array
    {
        // Only process sheet 0 (UCA_MER) to save memory and avoid calculating external vlookups
        return [
            0 => $this,
        ];
    }

    public function array(array $rows)
    {
        $outletsBatch = [];
        $kpiBatch = [];

        foreach ($rows as $row) {
            // Flexible detection of outlet ID: check 'ma_outlet2' (col 7), then 'ma_outlet', 'ma_cua_hang', 'outlet_id', 'id'
            $rawId = $row['ma_outlet2'] 
                ?? $row['ma_outlet'] 
                ?? $row['ma_cua_hang'] 
                ?? $row['outlet_id'] 
                ?? $row['id'] 
                ?? null;

            if (empty($rawId)) continue;
            $outletId = trim((string)$rawId);
            if ($outletId === '' || strtolower($outletId) === 'null' || strtolower($outletId) === 'none') continue;

            $name = trim((string)(
                $row['ten_cua_hang'] 
                ?? $row['ten_outlet'] 
                ?? $row['outlet_name'] 
                ?? $row['name'] 
                ?? 'Điểm bán lẻ MOFT'
            ));

            $rawAccount = trim((string)(
                $row['loai_outlet'] 
                ?? $row['chuoi_account'] 
                ?? $row['chuoi'] 
                ?? $row['account'] 
                ?? 'COOPMART'
            ));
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

            $rawSeg = strtolower(trim((string)(
                $row['nhom_cua_hang'] 
                ?? $row['kenh'] 
                ?? $row['segment'] 
                ?? $row['outlet_type_name'] 
                ?? 'Mini'
            )));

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
            $kpiBatch[$outletId] = [
                'month_year' => $this->monthYear,
                'outlet_id' => $outletId,
                'target_nnd_skus' => 4,
                'target_planogram_facings' => $targetFacing,
                'target_fair_share_pct' => 60.00,
            ];

            $auditBatch[$outletId] = [
                'id' => 'AUD_' . $this->monthYear . '_' . $outletId,
                'outlet_id' => $outletId,
                'mer_id' => '70900008',
                'audit_date' => date('Y-m-d'),
                'checkin_time' => date('Y-m-d 08:30:00'),
                'checkout_time' => date('Y-m-d 09:15:00'),
                'checkin_lat' => $lat,
                'checkin_lng' => $lng,
                'distance_meters' => 15.0,
                'status' => 'SUBMITTED',
                'survey_status' => 'SUCCESS',
                'kas_review_status' => 'PENDING',
            ];
        }

        // Fast batch upsert in chunks of 500
        $chunksOutlets = array_chunk(array_values($outletsBatch), 500);
        foreach ($chunksOutlets as $chunk) {
            Outlet::upsert(
                $chunk, 
                ['id'], 
                ['name', 'account', 'tier', 'segment', 'address', 'ward', 'district', 'province', 'area_id', 'special_province', 'latitude', 'longitude', 'is_active']
            );
        }

        $chunksKpi = array_chunk(array_values($kpiBatch), 500);
        foreach ($chunksKpi as $chunk) {
            KpiTarget::upsert(
                $chunk, 
                ['month_year', 'outlet_id'], 
                ['target_nnd_skus', 'target_planogram_facings', 'target_fair_share_pct']
            );
        }

        $chunksAudit = array_chunk(array_values($auditBatch), 500);
        foreach ($chunksAudit as $chunk) {
            \App\Models\Audit::upsert(
                $chunk,
                ['id'],
                ['outlet_id', 'mer_id', 'audit_date', 'checkin_lat', 'checkin_lng', 'status', 'survey_status', 'kas_review_status']
            );
        }

        $this->rowCount = count($outletsBatch);
    }

    public function getRowCount(): int
    {
        return $this->rowCount;
    }
}
