<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\KpiTarget;
use App\Models\Audit;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;

class OutletImportService
{
    private const HEADER_SKIP_IDS = [
        '', 'none', 'null', 'nan', 'na',
        'mã cửa hàng', 'mã outlet', 'outlet_id', 'external id',
        'account number', 'sem id', 'customer_id', 'code sem', 'id',
    ];

    /**
     * Import danh sách cửa hàng từ file Excel (Tháng 7-8-9 & file chuẩn hóa 36 cột) và khởi tạo KPI mặc định
     */
    public function importFromExcel($file, int $monthYear): array
    {
        ini_set('memory_limit', '1024M');
        set_time_limit(300);

        $filePath = is_string($file) ? $file : $file->getRealPath();
        $parsed = $this->parseExcelOutlets($filePath, $monthYear);

        return DB::transaction(function () use ($parsed, $monthYear) {
            foreach (array_chunk(array_values($parsed['outlets']), 500) as $chunk) {
                Outlet::upsert(
                    $chunk,
                    ['id'],
                    ['name', 'account', 'tier', 'segment', 'address', 'ward', 'district', 'province', 'area_id', 'special_province', 'latitude', 'longitude', 'is_active']
                );
            }

            foreach (array_chunk(array_values($parsed['kpis']), 500) as $chunk) {
                KpiTarget::upsert(
                    $chunk,
                    ['month_year', 'outlet_id'],
                    ['target_nnd_skus', 'target_planogram_facings', 'target_fair_share_pct']
                );
            }

            foreach (array_chunk(array_values($parsed['audits']), 500) as $chunk) {
                Audit::upsert(
                    $chunk,
                    ['id'],
                    ['outlet_id', 'mer_id', 'audit_date', 'checkin_lat', 'checkin_lng', 'status', 'survey_status', 'kas_review_status']
                );
            }

            return [
                'imported_count' => count($parsed['outlets']),
                'sheet_used' => $parsed['sheet_name'],
                'month_year' => $monthYear,
            ];
        });
    }

    /**
     * Đọc & chuẩn hóa các bản ghi từ file Excel OutletList (hỗ trợ đa định dạng T7, T8, T9 & Master_Outlets_Clean)
     * Ưu tiên đọc nhanh .xlsx bằng ZipArchive + XMLReader (~0.5-1s cho 4.500 dòng thay vì ~38s của PhpSpreadsheet).
     */
    public function parseExcelOutlets(string $filePath, int $monthYear): array
    {
        $fastResult = $this->readXlsxFast($filePath);
        if ($fastResult !== null) {
            return $this->normalizeRowsToBatches($fastResult['sheet_name'], $fastResult['rows'], $monthYear);
        }

        // Fallback cho .xls / .csv
        $reader = IOFactory::createReaderForFile($filePath);
        $reader->setReadDataOnly(true);

        $sheetName = 'Sheet1';
        if (method_exists($reader, 'listWorksheetNames')) {
            $sheetNames = $reader->listWorksheetNames($filePath);
            $sheetName = $this->pickBestSheet($sheetNames);
            if (method_exists($reader, 'setLoadSheetsOnly')) {
                $reader->setLoadSheetsOnly([$sheetName]);
            }
        }

        $spreadsheet = $reader->load($filePath);
        $sheet = $spreadsheet->getSheetByName($sheetName) ?? $spreadsheet->getSheet(0);
        $sheetName = $sheet->getTitle();
        $highestRow = $sheet->getHighestDataRow();

        if ($highestRow < 2) {
            $spreadsheet->disconnectWorksheets();
            unset($spreadsheet);
            return ['sheet_name' => $sheetName, 'outlets' => [], 'kpis' => [], 'audits' => []];
        }

        $colKeys = [];
        $seenHeaders = [];
        $maxColIdx = 0;
        $row1 = $sheet->getRowIterator(1, 1)->current();
        $cellIter = $row1->getCellIterator();
        $cellIter->setIterateOnlyExistingCells(true);
        foreach ($cellIter as $colLetter => $cell) {
            $base = preg_replace('/\s+/u', ' ', trim((string)$cell->getValue()));
            if ($base === '') continue;
            $idx = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::columnIndexFromString($colLetter);
            if ($idx > $maxColIdx) $maxColIdx = $idx;
            if (isset($seenHeaders[$base])) {
                $seenHeaders[$base]++;
                $colKeys[$colLetter] = $base . '_' . $seenHeaders[$base];
            } else {
                $seenHeaders[$base] = 0;
                $colKeys[$colLetter] = $base;
            }
        }

        if (empty($colKeys)) {
            $spreadsheet->disconnectWorksheets();
            unset($spreadsheet);
            return ['sheet_name' => $sheetName, 'outlets' => [], 'kpis' => [], 'audits' => []];
        }

        $lastColLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($maxColIdx);
        $rawRows = $sheet->rangeToArray("A2:{$lastColLetter}{$highestRow}", null, true, false, true);

        $spreadsheet->disconnectWorksheets();
        unset($spreadsheet);

        $mappedRows = [];
        foreach ($rawRows as $rawRow) {
            $row = [];
            foreach ($colKeys as $colLetter => $key) {
                $row[$key] = $rawRow[$colLetter] ?? null;
            }
            $mappedRows[] = $row;
        }

        return $this->normalizeRowsToBatches($sheetName, $mappedRows, $monthYear);
    }

    /**
     * Đọc nhanh .xlsx trực tiếp từ ZIP XML (giảm thời gian đọc 4.500 dòng từ 38s xuống < 1s)
     */
    private function readXlsxFast(string $filePath): ?array
    {
        if (!class_exists(\ZipArchive::class) || !class_exists(\XMLReader::class)) {
            return null;
        }

        $zip = new \ZipArchive();
        if ($zip->open($filePath) !== true) {
            return null;
        }

        try {
            $wbXml = $zip->getFromName('xl/workbook.xml');
            $relsXml = $zip->getFromName('xl/_rels/workbook.xml.rels');
            if ($wbXml === false || $relsXml === false) {
                return null;
            }

            // Map relationship IDs -> worksheet paths
            $relMap = [];
            $rels = @simplexml_load_string($relsXml);
            if (!$rels) return null;
            foreach ($rels->Relationship as $rel) {
                $rId = (string)$rel['Id'];
                $target = ltrim((string)$rel['Target'], '/');
                if (!str_starts_with($target, 'xl/')) {
                    $target = 'xl/' . $target;
                }
                $relMap[$rId] = $target;
            }

            // Read sheet names -> target xml path
            $sheets = [];
            $wb = @simplexml_load_string($wbXml);
            if (!$wb) return null;
            $wb->registerXPathNamespace('main', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
            $wb->registerXPathNamespace('r', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships');
            foreach ($wb->xpath('//main:sheets/main:sheet') as $sh) {
                $name = (string)$sh['name'];
                $attrs = $sh->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships');
                $rId = (string)$attrs['id'];
                if (isset($relMap[$rId])) {
                    $sheets[$name] = $relMap[$rId];
                }
            }

            if (empty($sheets)) return null;

            $sheetName = $this->pickBestSheet(array_keys($sheets));
            $sheetPath = $sheets[$sheetName];

            // Load sharedStrings if present (do NOT call $xr->next() inside while ($xr->read()) or it skips every other <si>!)
            $sharedStrings = [];
            $ssXml = $zip->getFromName('xl/sharedStrings.xml');
            if ($ssXml !== false) {
                $xr = new \XMLReader();
                $xr->XML($ssXml);
                while ($xr->read()) {
                    if ($xr->nodeType === \XMLReader::ELEMENT && $xr->localName === 'si') {
                        $sharedStrings[] = $xr->readString();
                    }
                }
                $xr->close();
            }

            $sheetXml = $zip->getFromName($sheetPath);
            if ($sheetXml === false) return null;

            $xr = new \XMLReader();
            $xr->XML($sheetXml);

            $colKeys = [];
            $seenHeaders = [];
            $rows = [];
            $currentRowNum = 0;
            $currentCells = [];

            while ($xr->read()) {
                if ($xr->nodeType === \XMLReader::ELEMENT && $xr->localName === 'row') {
                    $currentRowNum = (int)$xr->getAttribute('r');
                    $currentCells = [];
                } elseif ($xr->nodeType === \XMLReader::ELEMENT && $xr->localName === 'c') {
                    $ref = (string)$xr->getAttribute('r');
                    $type = (string)$xr->getAttribute('t');
                    $colLetter = preg_replace('/\d+/', '', $ref);
                    if ($currentRowNum > 1 && !isset($colKeys[$colLetter])) {
                        continue;
                    }

                    $val = null;
                    if (!$xr->isEmptyElement) {
                        $depth = $xr->depth;
                        while ($xr->read() && !($xr->nodeType === \XMLReader::END_ELEMENT && $xr->depth === $depth)) {
                            if ($xr->nodeType === \XMLReader::ELEMENT && $xr->localName === 'v') {
                                $raw = $xr->readString();
                                $val = ($type === 's') ? ($sharedStrings[(int)$raw] ?? '') : $raw;
                            } elseif ($xr->nodeType === \XMLReader::ELEMENT && $xr->localName === 'is') {
                                $val = $xr->readString();
                            }
                        }
                    }

                    if ($val !== null && $val !== '') {
                        $currentCells[$colLetter] = $val;
                    }
                } elseif ($xr->nodeType === \XMLReader::END_ELEMENT && $xr->localName === 'row') {
                    if ($currentRowNum === 1) {
                        foreach ($currentCells as $colLetter => $h) {
                            $base = preg_replace('/\s+/u', ' ', trim((string)$h));
                            if ($base === '') continue;
                            if (isset($seenHeaders[$base])) {
                                $seenHeaders[$base]++;
                                $colKeys[$colLetter] = $base . '_' . $seenHeaders[$base];
                            } else {
                                $seenHeaders[$base] = 0;
                                $colKeys[$colLetter] = $base;
                            }
                        }
                    } elseif ($currentRowNum > 1 && !empty($currentCells)) {
                        $row = [];
                        foreach ($colKeys as $colLetter => $key) {
                            $row[$key] = $currentCells[$colLetter] ?? null;
                        }
                        $rows[] = $row;
                    }
                }
            }
            $xr->close();

            return ['sheet_name' => $sheetName, 'rows' => $rows];
        } finally {
            $zip->close();
        }
    }

    private function normalizeRowsToBatches(string $sheetName, array $mappedRows, int $monthYear): array
    {
        $outletsBatch = [];
        $kpiBatch = [];
        $auditBatch = [];

        foreach ($mappedRows as $row) {

            $outletId = $this->extractOutletId($row);
            if ($outletId === '' || isset($outletsBatch[$outletId])) {
                continue;
            }

            $name = $this->getField($row, [
                'Tên cửa hàng', 'Tên Outlet', 'Outlet_Name', 'STORE Name',
                'Customer_Name', 'Account Name', 'Name',
            ]) ?: 'Điểm bán lẻ MOFT';

            $rawAccount = $this->getField($row, [
                'Loại outlet', 'Account', 'ACCOUNT', 'Customer Cluster New',
                'Customer Cluster SEM Current', 'Chuỗi (Account)', 'Chuỗi',
            ]);
            $account = $this->normalizeAccount($rawAccount, $name);

            $tier = $this->getField($row, ['Tier', 'Classification', 'Phân hạng']) ?: 'Silver';

            $rawSeg = mb_strtolower($this->getField($row, [
                'Nhóm cửa hàng', 'Segment', 'OutletTypeName', 'Sub Channel',
                'GroupSegment', 'Group_Segment', 'Kênh',
            ], 'segment'), 'UTF-8');

            if (str_contains($rawSeg, 'super') || str_contains($rawSeg, 'supper') || str_contains($rawSeg, 'hyper') || $rawSeg === 'h&s') {
                $segment = 'H&S';
            } elseif (str_contains($rawSeg, 'cvs')) {
                $segment = 'CVS';
            } else {
                $segment = 'Mini';
            }

            $address = preg_replace('/^NULL\s+/i', '', $this->getField($row, [
                'Địa chỉ', 'Address', 'Customer_Addr', 'Address 1: Street 2', 'Địa chỉ điểm bán',
            ]));
            $address = trim($address) ?: null;

            $ward = $this->getField($row, ['Quận huyện', 'DistrictName', 'WardName', 'Ward', 'District']) ?: null;
            $district = $this->getField($row, ['DistrictName', 'District', 'Quận huyện']) ?: $ward;

            $province = $this->getField($row, [
                'Tỉnh/Thành phố', 'ProvinceName', 'Tỉnh thành', 'Province',
                'PROVINCE_Update', 'PROVINCE_OLD', 'PROVINCE_Old',
            ]);
            if ($province === '' || $province === '0') {
                $province = 'Thành phố Hồ Chí Minh';
            }

            $rawArea = $this->getField($row, ['AreaID', 'Region_Update', 'Area', 'REGION', 'Vùng']);
            $areaId = preg_match('/^MF\d+$/i', $rawArea) ? strtoupper($rawArea) : 'MF2';

            $lat = 10.7768;
            $lng = 106.7008;
            $geoPoint = $this->getField($row, ['Geo point', 'geo', 'Tọa độ GPS']);
            if ($geoPoint !== '' && str_contains($geoPoint, ',')) {
                $parts = explode(',', $geoPoint);
                $lat = (float)trim(str_replace(['"', "'"], '', $parts[0]));
                $lng = (float)trim(str_replace(['"', "'"], '', $parts[1]));
            } else {
                $latStr = $this->getField($row, ['Latitude', 'Address 1: Latitude', 'Lat']);
                $lngStr = $this->getField($row, ['Longitude', 'Address 1: Longitude', 'Lng']);
                if ($latStr !== '') $lat = (float)$latStr;
                if ($lngStr !== '') $lng = (float)$lngStr;
            }

            $specialProvince = 0;
            $spStr = $this->getField($row, ['Special Province', 'special_province']);
            if ($spStr !== '') {
                $specialProvince = (int)$spStr;
            } else {
                $pLower = mb_strtolower($province, 'UTF-8');
                if (str_contains($pLower, 'hà nội') || str_contains($pLower, 'hải phòng') || str_contains($pLower, 'đà nẵng') || str_contains($pLower, 'khánh hòa') || str_contains($pLower, 'phú yên')) {
                    $specialProvince = 1;
                }
            }

            $outletsBatch[$outletId] = [
                'id' => $outletId,
                'name' => mb_substr($name, 0, 255),
                'account' => mb_substr($account, 0, 100),
                'tier' => mb_substr($tier, 0, 50),
                'segment' => $segment,
                'address' => $address ? mb_substr($address, 0, 255) : null,
                'ward' => $ward ? mb_substr($ward, 0, 100) : null,
                'district' => $district ? mb_substr($district, 0, 100) : null,
                'province' => mb_substr($province, 0, 100),
                'area_id' => mb_substr($areaId, 0, 50),
                'special_province' => $specialProvince,
                'latitude' => $lat,
                'longitude' => $lng,
                'is_active' => 1,
            ];

            $targetFacing = ($segment === 'H&S') ? 60 : (($segment === 'Mini') ? 35 : 20);
            $kpiBatch[$outletId] = [
                'month_year' => $monthYear,
                'outlet_id' => $outletId,
                'target_nnd_skus' => 4,
                'target_planogram_facings' => $targetFacing,
                'target_fair_share_pct' => 60.00,
            ];

            $auditBatch[$outletId] = [
                'id' => mb_substr('AUD_' . $monthYear . '_' . $outletId, 0, 50),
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

        return [
            'sheet_name' => $sheetName,
            'outlets' => $outletsBatch,
            'kpis' => $kpiBatch,
            'audits' => $auditBatch,
        ];
    }

    private function pickBestSheet(array $sheetNames): string
    {
        $priority = [
            'Master_Outlets_Clean',
            'UCA_MER',
            'MER_UCA',
            'KAS_Outlet',
            'All_KAS',
            'All_Mer',
            'Store master',
            '1',
            'Sheet1',
        ];
        foreach ($priority as $target) {
            if (in_array($target, $sheetNames, true)) {
                return $target;
            }
        }
        foreach ($sheetNames as $sn) {
            if (!preg_match('/^(pv|pivot|source_db|sheet2|sheet3|sheet6|sheet7)$/i', trim($sn))) {
                return $sn;
            }
        }
        return $sheetNames[0];
    }

    private function getField(array $row, array $exactKeys, ?string $prefixFallback = null): string
    {
        foreach ($exactKeys as $k) {
            if (array_key_exists($k, $row) && $row[$k] !== null && trim((string)$row[$k]) !== '') {
                return trim((string)$row[$k]);
            }
        }
        if ($prefixFallback !== null) {
            $pLower = mb_strtolower($prefixFallback, 'UTF-8');
            foreach ($row as $k => $v) {
                if (str_starts_with(mb_strtolower((string)$k, 'UTF-8'), $pLower) && $v !== null && trim((string)$v) !== '') {
                    return trim((string)$v);
                }
            }
        }
        return '';
    }

    private function normalizeIdVal($val): string
    {
        if ($val === null) return '';
        $s = trim((string)$val);
        if (preg_match('/^\d+\.0$/', $s)) {
            $s = substr($s, 0, -2);
        }
        return $s;
    }

    private function isLikelyOutletCode(string $val): bool
    {
        if ($val === '') return false;
        if (in_array(mb_strtolower($val, 'UTF-8'), self::HEADER_SKIP_IDS, true)) return false;
        return preg_match('/^\d{4,}$/', $val) === 1 || (!str_contains($val, ' ') && strlen($val) >= 3);
    }

    private function extractOutletId(array $row): string
    {
        $preferredKeys = [
            'Mã Outlet_1',
            'Mã Outlet2',
            'Outlet_ID_1',
            'Outlet_ID',
            'External ID',
            'Account Number',
            'Customer_ID',
            'Code SEM',
            'SEM ID',
            'Mã cửa hàng',
            'Mã Outlet',
        ];

        foreach ($preferredKeys as $k) {
            if (!array_key_exists($k, $row)) continue;
            $v = $this->normalizeIdVal($row[$k]);
            if ($this->isLikelyOutletCode($v)) {
                return $v;
            }
        }

        $hasDupMaOutlet = array_key_exists('Mã Outlet_1', $row);
        foreach ($preferredKeys as $k) {
            if ($hasDupMaOutlet && $k === 'Mã Outlet') continue;
            if (!array_key_exists($k, $row)) continue;
            $v = $this->normalizeIdVal($row[$k]);
            if ($v !== '' && !in_array(mb_strtolower($v, 'UTF-8'), self::HEADER_SKIP_IDS, true)) {
                return $v;
            }
        }

        if (!array_key_exists('Tên Outlet', $row) && !$hasDupMaOutlet && array_key_exists('ID', $row)) {
            $v = $this->normalizeIdVal($row['ID']);
            if ($this->isLikelyOutletCode($v)) {
                return $v;
            }
        }

        return '';
    }

    private function normalizeAccount(string $rawAccount, string $name): string
    {
        $accUpper = strtoupper(trim($rawAccount));
        if ($accUpper === 'SGC') {
            return stripos($name, 'xtra') !== false ? 'COOPXTRA' : 'CO.OPMART';
        }
        if ($accUpper === 'COOPMART' || $accUpper === 'COOP') {
            return 'CO.OPMART';
        }
        if ($accUpper === 'COOPXTRA' || $accUpper === 'CO.OPXTRA') {
            return 'COOPXTRA';
        }
        if (str_starts_with($accUpper, 'WIN+') || str_starts_with($accUpper, 'WINLIFE') || str_starts_with($accUpper, 'W1-') || str_starts_with($accUpper, 'W4-') || str_starts_with($accUpper, 'V1-') || str_starts_with($accUpper, 'V4-')) {
            return 'WIN+';
        }
        if ($accUpper === 'WM' || $accUpper === 'WINMART') {
            return 'WINMART';
        }
        if ($accUpper === 'BIG C' || $accUpper === 'BIGC') {
            return 'GO';
        }
        if ($accUpper === '' || $accUpper === 'OTHERS') {
            $lower = mb_strtolower($name, 'UTF-8');
            if (str_contains($lower, 'winmart+') || str_contains($lower, 'win+')) return 'WIN+';
            if (str_contains($lower, 'winmart')) return 'WINMART';
            if (str_contains($lower, 'big c') || str_contains($lower, 'bigc') || str_contains($lower, 'go!')) return 'GO';
            if (str_contains($lower, 'co.opxtra') || str_contains($lower, 'coopxtra')) return 'COOPXTRA';
            if (str_contains($lower, 'co.opmart') || str_contains($lower, 'coopmart')) return 'CO.OPMART';
            if (str_contains($lower, 'mega')) return 'MEGA';
            return 'Others';
        }
        return $rawAccount;
    }

    /**
     * Lấy danh sách điểm bán có phân trang & bộ lọc
     */
    public function getOutletsList(array $filters = [], int $perPage = 15)
    {
        $query = Outlet::with(['kpiTargets' => function ($q) {
            $q->orderBy('month_year', 'desc');
        }]);

        if (!empty($filters['search'])) {
            $s = $filters['search'];
            $query->where(function ($q) use ($s) {
                $q->where('name', 'LIKE', "%{$s}%")
                  ->orWhere('id', 'LIKE', "%{$s}%")
                  ->orWhere('address', 'LIKE', "%{$s}%");
            });
        }

        if (!empty($filters['account']) && $filters['account'] !== 'ALL') {
            $query->where('account', 'LIKE', "%{$filters['account']}%");
        }

        if (!empty($filters['segment']) && $filters['segment'] !== 'ALL') {
            $query->where('segment', $filters['segment']);
        }

        if (!empty($filters['tier']) && $filters['tier'] !== 'ALL') {
            $query->where('tier', $filters['tier']);
        }

        if (!empty($filters['province']) && $filters['province'] !== 'ALL') {
            $query->where('province', 'LIKE', "%{$filters['province']}%");
        }

        if (!empty($filters['area_id']) && $filters['area_id'] !== 'ALL') {
            $query->where('area_id', $filters['area_id']);
        }

        if (!empty($filters['month']) && $filters['month'] !== 'ALL') {
            $m = trim((string)$filters['month']);
            $ymInt = (int)str_replace('-', '', $m); // '2026-11' -> 202611
            $query->where(function ($mq) use ($m, $ymInt) {
                $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                   ->orWhereHas('kpiTargets', fn($kq) => $kq->where('month_year', $ymInt));
            });
        }

        return $query->orderBy('id', 'asc')->paginate($perPage);
    }
}
