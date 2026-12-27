<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class GeoMapController extends BaseApiController
{
    private const NOMINATIM_HEADERS = [
        'User-Agent' => 'MOFT-KPI-Tool/1.0 (Smollan Heineken Merchandising App)',
        'Accept-Language' => 'vi,en;q=0.8',
    ];

    /**
     * Tạo HTTP client: giữ xác thực TLS mặc định trên Linux/Production;
     * chỉ bỏ qua kiểm tra CA bundle khi chạy cục bộ Windows WAMP không cấu hình curl.cainfo.
     */
    private static function httpClient(int $timeout = 6)
    {
        $client = Http::withHeaders(self::NOMINATIM_HEADERS)->timeout($timeout);
        if (PHP_OS_FAMILY === 'Windows' && empty(ini_get('curl.cainfo')) && empty(ini_get('openssl.cafile'))) {
            $client = $client->withoutVerifying();
        }
        return $client;
    }

    /**
     * Helper dùng chung: Reverse Geocode (lat, lng) -> Địa chỉ tiếng Việt rõ ràng
     */
    public static function reverseGeocodeHelper(float $lat, float $lng): ?array
    {
        try {
            $res = self::httpClient(5)
                ->get('https://nominatim.openstreetmap.org/reverse', [
                    'format' => 'jsonv2',
                    'addressdetails' => 1,
                    'lat' => $lat,
                    'lon' => $lng,
                    'zoom' => 18,
                ]);

            if (!$res->successful()) {
                return null;
            }

            $data = $res->json();
            if (!is_array($data) || empty($data['display_name'])) {
                return null;
            }

            $addr = $data['address'] ?? [];
            $house = $addr['house_number'] ?? '';
            $road = $addr['road'] ?? $addr['pedestrian'] ?? $addr['hamlet'] ?? '';
            $ward = $addr['suburb'] ?? $addr['quarter'] ?? $addr['village'] ?? $addr['neighbourhood'] ?? '';
            $district = $addr['city_district'] ?? $addr['county'] ?? $addr['town'] ?? $addr['district'] ?? '';
            $province = $addr['city'] ?? $addr['state'] ?? $addr['province'] ?? '';

            $streetPart = trim(implode(' ', array_filter([$house, $road])));
            $shortParts = array_values(array_unique(array_filter([$streetPart, $ward, $district, $province])));
            $shortAddress = !empty($shortParts) ? implode(', ', $shortParts) : $data['display_name'];

            return [
                'lat' => $lat,
                'lng' => $lng,
                'display_name' => (string)$data['display_name'],
                'short_address' => $shortAddress,
                'address' => $streetPart ?: $shortAddress,
                'ward' => (string)$ward,
                'district' => (string)$district,
                'province' => (string)$province,
            ];
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Helper dùng chung: Forward Geocode (address -> lat, lng)
     */
    public static function forwardGeocodeHelper(string $query, int $limit = 5): array
    {
        try {
            $res = self::httpClient(6)
                ->get('https://nominatim.openstreetmap.org/search', [
                    'format' => 'jsonv2',
                    'addressdetails' => 1,
                    'countrycodes' => 'vn',
                    'limit' => $limit,
                    'q' => $query,
                ]);

            if (!$res->successful()) {
                return [];
            }

            $items = $res->json();
            if (!is_array($items)) {
                return [];
            }

            return array_map(function ($item) {
                $addr = $item['address'] ?? [];
                $house = $addr['house_number'] ?? '';
                $road = $addr['road'] ?? $addr['pedestrian'] ?? '';
                $ward = $addr['suburb'] ?? $addr['quarter'] ?? $addr['village'] ?? $addr['neighbourhood'] ?? '';
                $district = $addr['city_district'] ?? $addr['county'] ?? $addr['town'] ?? $addr['district'] ?? '';
                $province = $addr['city'] ?? $addr['state'] ?? $addr['province'] ?? '';
                $street = trim(implode(' ', array_filter([$house, $road])));
                $shortParts = array_values(array_unique(array_filter([$street, $ward, $district, $province])));

                return [
                    'lat' => (float)($item['lat'] ?? 0),
                    'lng' => (float)($item['lon'] ?? 0),
                    'display_name' => (string)($item['display_name'] ?? ''),
                    'short_address' => !empty($shortParts) ? implode(', ', $shortParts) : (string)($item['display_name'] ?? ''),
                    'address' => $street ?: (string)($item['name'] ?? ''),
                    'ward' => (string)$ward,
                    'district' => (string)$district,
                    'province' => (string)$province,
                ];
            }, $items);
        } catch (\Throwable $e) {
            return [];
        }
    }

    /**
     * GET /api/v1/geo/search?q=...
     * Tìm kiếm địa điểm từ OpenStreetMap Nominatim (dùng cho Map Picker tạo/sửa cửa hàng)
     */
    public function search(Request $request): JsonResponse
    {
        $q = trim((string)$request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return $this->errorResponse('Vui lòng nhập ít nhất 2 ký tự địa chỉ để tìm kiếm.', 422);
        }

        $results = self::forwardGeocodeHelper($q, 6);
        return $this->successResponse($results, 'Tìm kiếm địa điểm thành công.');
    }

    /**
     * GET /api/v1/geo/reverse?lat=...&lng=...
     * Chuyển tọa độ GPS -> Địa chỉ thực tế (dùng cho Chấm công & chọn điểm trên bản đồ)
     */
    public function reverse(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lng' => 'required|numeric|between:-180,180',
        ]);

        $info = self::reverseGeocodeHelper((float)$validated['lat'], (float)$validated['lng']);
        if (!$info) {
            return $this->successResponse([
                'lat' => (float)$validated['lat'],
                'lng' => (float)$validated['lng'],
                'display_name' => sprintf('Vị trí (%.5f, %.5f)', $validated['lat'], $validated['lng']),
                'short_address' => sprintf('Vị trí (%.5f, %.5f)', $validated['lat'], $validated['lng']),
                'address' => '',
                'ward' => '',
                'district' => '',
                'province' => '',
            ], 'Không thể tra cứu tên đường lúc này, tạm sử dụng tọa độ.');
        }

        return $this->successResponse($info, 'Tra cứu địa chỉ thành công.');
    }

    /**
     * POST /api/v1/geo/geocode-outlets
     * Tự động gọi OpenStreetMap Nominatim lấy tọa độ cho các cửa hàng có địa chỉ nhưng chưa có lat/lng và lưu vào MySQL
     */
    public function geocodeOutlets(Request $request): JsonResponse
    {
        $outletIds = $request->input('outlet_ids');
        $limit = min(15, max(1, (int)$request->input('limit', 10)));

        $query = DB::table('outlets')
            ->where(function ($q) {
                $q->whereNull('latitude')
                  ->orWhereNull('longitude')
                  ->orWhere('latitude', 0)
                  ->orWhere('longitude', 0);
            })
            ->whereNotNull('address')
            ->where('address', '!=', '');

        if (is_array($outletIds) && !empty($outletIds)) {
            $query->whereIn('id', array_map('strval', $outletIds));
        }

        $missing = $query->limit($limit)->get(['id', 'name', 'address', 'district', 'province']);
        $updated = [];
        $failed = [];

        foreach ($missing as $idx => $o) {
            if ($idx > 0) {
                usleep(450000); // Giãn cách nhẹ tôn trọng rate limit Nominatim
            }

            $candidates = array_filter([
                trim(implode(', ', array_filter([$o->address, $o->district, $o->province, 'Vietnam']))),
                trim(implode(', ', array_filter([$o->district, $o->province, 'Vietnam']))),
            ]);

            $found = null;
            foreach ($candidates as $addrStr) {
                $hits = self::forwardGeocodeHelper($addrStr, 1);
                if (!empty($hits) && abs($hits[0]['lat']) > 0.1 && abs($hits[0]['lng']) > 0.1) {
                    $found = $hits[0];
                    break;
                }
            }

            if ($found) {
                DB::table('outlets')->where('id', $o->id)->update([
                    'latitude' => $found['lat'],
                    'longitude' => $found['lng'],
                    'updated_at' => now(),
                ]);
                $updated[] = [
                    'id' => (string)$o->id,
                    'name' => $o->name,
                    'latitude' => $found['lat'],
                    'longitude' => $found['lng'],
                ];
            } else {
                $failed[] = (string)$o->id;
            }
        }

        return $this->successResponse([
            'updated_count' => count($updated),
            'failed_count' => count($failed),
            'updated' => $updated,
            'failed' => $failed,
        ], 'Đã cập nhật tọa độ cho ' . count($updated) . ' cửa hàng.');
    }

    /**
     * POST /api/v1/geo/route
     * Tính lộ trình nhiều điểm qua OSRM Multi-Waypoint (/route/v1/ hoặc /trip/v1/)
     * Tự động dự phòng nối đường thẳng + tính khoảng cách Haversine nếu OSRM lỗi/timeout.
     */
    public function calculateRoute(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'waypoints' => 'required|array|min:2|max:40',
            'waypoints.*.id' => 'nullable|string|max:100',
            'waypoints.*.name' => 'nullable|string|max:200',
            'waypoints.*.lat' => 'required|numeric|between:-90,90',
            'waypoints.*.lng' => 'required|numeric|between:-180,180',
            'optimize' => 'nullable|boolean',
        ]);

        $waypoints = array_values($validated['waypoints']);
        $optimize = (bool)($validated['optimize'] ?? false);

        // Nếu optimize=true và có >= 3 điểm -> gọi OSRM /trip/v1/ (giữ điểm đầu tiên là vị trí xuất phát, tự xếp đường ngắn nhất)
        // Ngược lại -> gọi OSRM /route/v1/ giữ đúng thứ tự 1 -> 2 -> 3 -> ...
        $useTrip = $optimize && count($waypoints) >= 3;

        // OSRM bắt buộc truyền theo thứ tự lng,lat
        $coordsStr = implode(';', array_map(
            fn($w) => sprintf('%.6F,%.6F', (float)$w['lng'], (float)$w['lat']),
            $waypoints
        ));

        try {
            if ($useTrip) {
                $url = "https://router.project-osrm.org/trip/v1/driving/{$coordsStr}";
                $params = [
                    'source' => 'first',
                    'roundtrip' => 'false',
                    'overview' => 'full',
                    'geometries' => 'geojson',
                    'steps' => 'true',
                ];
            } else {
                $url = "https://router.project-osrm.org/route/v1/driving/{$coordsStr}";
                $params = [
                    'overview' => 'full',
                    'geometries' => 'geojson',
                    'steps' => 'true',
                ];
            }

            $res = self::httpClient(8)
                ->get($url, $params);

            if ($res->successful()) {
                $json = $res->json();
                $routeObj = $useTrip ? ($json['trips'][0] ?? null) : ($json['routes'][0] ?? null);

                if (is_array($routeObj) && !empty($routeObj['geometry']['coordinates'])) {
                    // Đổi [lng, lat] từ GeoJSON sang [lat, lng] cho Leaflet Polyline
                    $polyline = array_map(
                        fn($pt) => [(float)$pt[1], (float)$pt[0]],
                        $routeObj['geometry']['coordinates']
                    );

                    // Xác định thứ tự điểm sau khi OSRM xếp (nếu dùng /trip/v1/)
                    $orderedIndices = array_keys($waypoints);
                    if ($useTrip && !empty($json['waypoints']) && is_array($json['waypoints'])) {
                        $indexed = [];
                        foreach ($json['waypoints'] as $origIdx => $wpMeta) {
                            $indexed[] = [
                                'orig_idx' => $origIdx,
                                'trip_pos' => (int)($wpMeta['waypoint_index'] ?? $origIdx),
                            ];
                        }
                        usort($indexed, fn($a, $b) => $a['trip_pos'] <=> $b['trip_pos']);
                        $orderedIndices = array_map(fn($x) => $x['orig_idx'], $indexed);
                    }

                    $legs = [];
                    foreach (($routeObj['legs'] ?? []) as $legIdx => $leg) {
                        $legs[] = [
                            'from_index' => $orderedIndices[$legIdx] ?? $legIdx,
                            'to_index' => $orderedIndices[$legIdx + 1] ?? ($legIdx + 1),
                            'distance_km' => round(((float)($leg['distance'] ?? 0)) / 1000, 2),
                            'duration_minutes' => max(1, (int)round(((float)($leg['duration'] ?? 0)) / 60)),
                        ];
                    }

                    $totalKm = round(((float)($routeObj['distance'] ?? 0)) / 1000, 2);
                    $totalMinutes = max(1, (int)round(((float)($routeObj['duration'] ?? 0)) / 60));

                    return $this->successResponse([
                        'source' => $useTrip ? 'osrm_trip' : 'osrm_route',
                        'fallback' => false,
                        'total_km' => $totalKm,
                        'total_minutes' => $totalMinutes,
                        'ordered_indices' => $orderedIndices,
                        'legs' => $legs,
                        'geometry' => $polyline,
                    ], 'Tính lộ trình thực tế qua OSRM thành công.');
                }
            }
        } catch (\Throwable $e) {
            // Chuyển sang fallback Haversine bên dưới
        }

        // =====================================================================
        // DỰ PHÒNG (FALLBACK): Nối đường thẳng + Haversine (và Nearest Neighbor nếu optimize)
        // =====================================================================
        $orderedIndices = array_keys($waypoints);
        if ($useTrip) {
            $remaining = array_slice($orderedIndices, 1);
            $orderedIndices = [0];
            $cur = $waypoints[0];
            while (!empty($remaining)) {
                $bestKey = 0;
                $bestDist = INF;
                foreach ($remaining as $k => $candIdx) {
                    $d = self::haversineKm((float)$cur['lat'], (float)$cur['lng'], (float)$waypoints[$candIdx]['lat'], (float)$waypoints[$candIdx]['lng']);
                    if ($d < $bestDist) {
                        $bestDist = $d;
                        $bestKey = $k;
                    }
                }
                $chosenIdx = $remaining[$bestKey];
                array_splice($remaining, $bestKey, 1);
                $orderedIndices[] = $chosenIdx;
                $cur = $waypoints[$chosenIdx];
            }
        }

        $legs = [];
        $polyline = [];
        $totalKm = 0.0;
        foreach ($orderedIndices as $pos => $origIdx) {
            $wp = $waypoints[$origIdx];
            $polyline[] = [(float)$wp['lat'], (float)$wp['lng']];
            if ($pos > 0) {
                $prevWp = $waypoints[$orderedIndices[$pos - 1]];
                $distKm = self::haversineKm((float)$prevWp['lat'], (float)$prevWp['lng'], (float)$wp['lat'], (float)$wp['lng']);
                $totalKm += $distKm;
                $legs[] = [
                    'from_index' => $orderedIndices[$pos - 1],
                    'to_index' => $origIdx,
                    'distance_km' => $distKm,
                    'duration_minutes' => max(1, (int)round(($distKm / 25) * 60)),
                ];
            }
        }

        $totalKm = round($totalKm, 2);
        return $this->successResponse([
            'source' => 'haversine_fallback',
            'fallback' => true,
            'total_km' => $totalKm,
            'total_minutes' => max(1, (int)round(($totalKm / 25) * 60)),
            'ordered_indices' => $orderedIndices,
            'legs' => $legs,
            'geometry' => $polyline,
        ], 'OSRM tạm gián đoạn — đã tự động dự phòng tính khoảng cách Haversine.');
    }

    private static function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadius = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) * sin($dLat / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) * sin($dLng / 2);
        $c = 2 * atan2(sqrt($a), sqrt(max(0.0, 1 - $a)));
        return round($earthRadius * $c, 2);
    }
}
