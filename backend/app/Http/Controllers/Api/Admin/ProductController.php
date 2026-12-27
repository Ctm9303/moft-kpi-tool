<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends BaseApiController
{
    /**
     * GET /api/v1/admin/products
     * Danh sách sản phẩm (Khớp giao diện Hình ảnh 2 - SẢN PHẨM)
     */
    public function index(Request $request): JsonResponse
    {
        $query = Product::orderBy('id', 'asc');

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->where(function ($q) use ($s) {
                $q->where('product_name', 'LIKE', "%{$s}%")
                  ->orWhere('id', 'LIKE', "%{$s}%")
                  ->orWhere('group_name', 'LIKE', "%{$s}%");
            });
        }

        if ($request->filled('group_name') && $request->input('group_name') !== 'ALL') {
            $query->where('group_name', $request->input('group_name'));
        }

        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $m = trim((string)$request->input('month'));
            $query->where(function ($mq) use ($m) {
                $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                   ->orWhereIn('id', function ($sub) use ($m) {
                       $sub->select('product_code')->from('product_allocations')
                           ->whereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]);
                   });
            });
        }

        $perPage = (int)$request->input('per_page', 25);
        $products = $query->paginate($perPage);

        $summary = [
            'total_products' => Product::count(),
            'active_products' => Product::where('is_active', true)->count(),
            'promo_products' => Product::where('is_promo', true)->count(),
            'total_allocations' => DB::table('product_allocations')->count(),
        ];

        return $this->successResponse([
            'products' => $products,
            'summary' => $summary,
        ], 'Lấy danh mục sản phẩm thành công.');
    }

    /**
     * POST /api/v1/admin/products
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'id' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9._-]{2,50}$/', 'unique:products,id'],
            'product_name' => 'required|string|min:2|max:150',
            'brand' => 'nullable|string|max:100',
            'group_name' => 'required|string|max:100',
            'price' => 'nullable|numeric|min:0|max:100000000',
            'unit' => 'nullable|string|max:50',
            'is_active' => 'boolean',
            'is_promo' => 'boolean',
            'default_facing' => 'nullable|integer|min:0|max:500',
        ], [
            'id.required' => 'Mã sản phẩm là bắt buộc.',
            'id.regex' => 'Mã sản phẩm chỉ gồm chữ không dấu, số và . _ - (2–50 ký tự).',
            'id.unique' => 'Mã sản phẩm này đã tồn tại.',
            'product_name.required' => 'Tên sản phẩm là bắt buộc.',
            'price.min' => 'Giá sàn sản phẩm không được là số âm.',
        ]);

        $product = Product::create([
            'id' => $request->input('id'),
            'product_name' => $request->input('product_name'),
            'brand' => $request->input('brand', 'Heineken'),
            'group_name' => $request->input('group_name'),
            'price' => $request->input('price'),
            'unit' => $request->input('unit', 'Thùng 24'),
            'is_active' => $request->input('is_active', true),
            'is_promo' => $request->input('is_promo', false),
            'default_facing' => $request->input('default_facing', 1),
        ]);

        return $this->successResponse($product, 'Thêm sản phẩm mới thành công.', 201);
    }

    /**
     * PUT /api/v1/admin/products/{id}
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $validated = $request->validate([
            'product_name' => 'sometimes|required|string|min:2|max:150',
            'brand' => 'sometimes|nullable|string|max:100',
            'group_name' => 'sometimes|required|string|max:100',
            'price' => 'sometimes|nullable|numeric|min:0|max:100000000',
            'unit' => 'sometimes|nullable|string|max:50',
            'is_active' => 'sometimes|boolean',
            'is_promo' => 'sometimes|boolean',
            'default_facing' => 'sometimes|nullable|integer|min:0|max:500',
        ], [
            'price.min' => 'Giá sàn sản phẩm không được là số âm.',
        ]);
        $product->update($validated);

        return $this->successResponse($product, 'Cập nhật thông tin sản phẩm thành công.');
    }

    /**
     * DELETE /api/v1/admin/products/{id}
     */
    public function destroy(string $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $product->delete();
        return $this->successResponse(null, 'Đã xóa sản phẩm thành công.');
    }

    /**
     * GET /api/v1/admin/products/export-excel
     * Xuất Excel danh mục sản phẩm theo bộ lọc Tháng / Nhóm (vẫn xuất header khi 0 dòng)
     */
    public function exportExcel(Request $request)
    {
        $query = Product::orderBy('id', 'asc');
        if ($request->filled('search')) {
            $s = trim((string)$request->input('search'));
            $query->where(fn($q) => $q->where('product_name', 'LIKE', "%{$s}%")->orWhere('id', 'LIKE', "%{$s}%")->orWhere('group_name', 'LIKE', "%{$s}%"));
        }
        if ($request->filled('group_name') && $request->input('group_name') !== 'ALL') {
            $query->where('group_name', $request->input('group_name'));
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $m = trim((string)$request->input('month'));
            $query->where(function ($mq) use ($m) {
                $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                   ->orWhereIn('id', function ($sub) use ($m) {
                       $sub->select('product_code')->from('product_allocations')
                           ->whereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]);
                   });
            });
        }

        $rows = $query->get();
        $rowCount = $rows->count();

        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Products');
        $sheet->fromArray([[
            'Mã sản phẩm', 'Tên sản phẩm', 'Thương hiệu', 'Nhóm sản phẩm', 'Giá sàn (VND)', 'Đơn vị', 'Đang hoạt động', 'CTKM', 'Ngày tạo'
        ]], null, 'A1');

        $r = 2;
        foreach ($rows as $p) {
            $sheet->fromArray([[
                $p->id, $p->product_name, $p->brand, $p->group_name, $p->price, $p->unit,
                $p->is_active ? 'Có' : 'Không', $p->is_promo ? 'Có' : 'Không',
                $p->created_at ? $p->created_at->format('Y-m-d H:i') : ''
            ]], null, 'A' . $r);
            $r++;
        }

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        $fileName = 'products_export_' . date('Y-m-d_His') . '.xlsx';
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }

    /**
     * POST /api/v1/admin/products/bulk-delete
     * Hỗ trợ 3 chế độ an toàn: SELECTED, FILTERED (tháng/nhóm SP/thương hiệu/tìm mã), ALL + dry_run xem trước
     */
    public function bulkDelete(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'scope' => 'required|in:ALL,MONTH,FILTERED,SELECTED',
            'dry_run' => 'nullable|boolean',
            'ids' => 'nullable|array',
            'month' => 'nullable|string',
            'search' => 'nullable|string',
            'group_name' => 'nullable|string',
            'brand' => 'nullable|string',
        ]);

        $query = Product::query();
        $scope = $validated['scope'];

        if ($scope === 'SELECTED') {
            $idsIn = array_values(array_filter($validated['ids'] ?? []));
            if (empty($idsIn)) {
                return $this->errorResponse('Vui lòng tick chọn ít nhất 1 sản phẩm cần xóa.', 422);
            }
            $query->whereIn('id', $idsIn);
        } elseif ($scope === 'FILTERED' || $scope === 'MONTH') {
            $hasAnyFilter = false;
            if (!empty($validated['search'])) {
                $s = trim($validated['search']);
                $query->where(fn($q) => $q->where('id', 'LIKE', "%{$s}%")->orWhere('product_name', 'LIKE', "%{$s}%"));
                $hasAnyFilter = true;
            }
            if (!empty($validated['month']) && $validated['month'] !== 'ALL') {
                $m = trim($validated['month']);
                $query->where(function ($mq) use ($m) {
                    $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                       ->orWhereIn('id', function ($sub) use ($m) {
                           $sub->select('product_code')->from('product_allocations')
                               ->whereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]);
                       });
                });
                $hasAnyFilter = true;
            }
            if (!empty($validated['group_name']) && $validated['group_name'] !== 'ALL') {
                $query->where('group_name', 'LIKE', '%' . trim($validated['group_name']) . '%');
                $hasAnyFilter = true;
            }
            if (!empty($validated['brand']) && $validated['brand'] !== 'ALL') {
                $query->where('brand', 'LIKE', '%' . trim($validated['brand']) . '%');
                $hasAnyFilter = true;
            }
            if (!$hasAnyFilter) {
                return $this->errorResponse('Vui lòng chọn ít nhất 1 điều kiện lọc (Tháng, Nhóm sản phẩm, Thương hiệu hoặc Mã SP).', 422);
            }
        }

        if (!empty($validated['dry_run'])) {
            $matchedCount = (clone $query)->count();
            $samples = (clone $query)->limit(5)->get(['id', 'product_name', 'group_name'])->map(fn($p) => [
                'id' => (string)$p->id,
                'label' => "{$p->id} — {$p->product_name}" . ($p->group_name ? " [{$p->group_name}]" : ''),
            ])->values();
            return $this->successResponse([
                'matched_count' => $matchedCount,
                'sample_items' => $samples,
            ], "Tìm thấy {$matchedCount} sản phẩm khớp điều kiện.");
        }

        $deletedCount = DB::transaction(function () use ($query) {
            $ids = $query->pluck('id')->all();
            if (empty($ids)) return 0;

            DB::table('product_allocations')->whereIn('product_code', $ids)->delete();
            DB::table('ai_detected_items')->whereIn('product_id', $ids)->delete();
            return Product::whereIn('id', $ids)->delete();
        });

        \App\Services\ActivityLogger::log($request, 'BULK_DELETE', 'PRODUCTS', $scope, "Xóa {$deletedCount} sản phẩm theo chế độ {$scope}.");

        $msg = $deletedCount > 0
            ? "Đã xóa {$deletedCount} sản phẩm cùng phân bổ liên quan."
            : "Không có sản phẩm nào khớp điều kiện đã chọn.";
        return $this->successResponse(['deleted_count' => $deletedCount], $msg);
    }

    /**
     * POST /api/v1/admin/products/import-master
     * Nhập danh sách sản phẩm (Master Product Excel / CSV)
     */
    public function importMaster(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file',
        ]);

        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension());
        $rows = [];

        if ($ext === 'csv' || $ext === 'txt') {
            $content = file_get_contents($file->getRealPath());
            $lines = preg_split("/\r\n|\n|\r/", trim($content));
            foreach ($lines as $line) {
                if (trim($line) !== '') $rows[] = str_getcsv($line);
            }
        } else {
            $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
            // Try sheet 'Product_T8' or active sheet
            $sheet = $spreadsheet->getSheetByName('Product_T8') ?: $spreadsheet->getActiveSheet();
            $rows = $sheet->toArray(null, true, true, true);
        }

        $count = 0;
        $batch = [];

        foreach ($rows as $r) {
            $vals = array_values(is_array($r) ? $r : str_getcsv($r));
            if (empty($vals) || empty($vals[0])) continue;

            $code = trim((string)$vals[0]);
            if (stripos($code, 'Mã') !== false || stripos($code, 'Product') !== false || stripos($code, 'Code') !== false) {
                continue;
            }

            $name = isset($vals[1]) ? trim((string)$vals[1]) : 'Sản phẩm ' . $code;
            $group = isset($vals[2]) ? trim((string)$vals[2]) : 'Price Com';
            $price = (isset($vals[3]) && is_numeric(trim($vals[3]))) ? (float)trim($vals[3]) : null;
            $unit = isset($vals[4]) ? trim((string)$vals[4]) : 'Thùng 24';
            $isActive = isset($vals[5]) && (strtolower(trim($vals[5])) === 'false' || trim($vals[5]) === '0') ? 0 : 1;
            $isPromo = (stripos($group, 'CTKM') !== false || (isset($vals[6]) && !empty($vals[6]))) ? 1 : 0;

            $batch[$code] = [
                'id' => $code,
                'product_name' => $name,
                'brand' => stripos($name, 'tiger') !== false ? 'Tiger' : (stripos($name, 'larue') !== false ? 'Larue' : (stripos($name, 'bia việt') !== false ? 'Bia Việt' : 'Heineken')),
                'group_name' => $group,
                'price' => $price,
                'unit' => $unit ?: 'Thùng 24',
                'is_active' => $isActive,
                'is_promo' => $isPromo,
                'default_facing' => 1,
            ];
            $count++;
        }

        if (!empty($batch)) {
            $chunks = array_chunk(array_values($batch), 500);
            foreach ($chunks as $chunk) {
                Product::upsert(
                    $chunk,
                    ['id'],
                    ['product_name', 'brand', 'group_name', 'price', 'unit', 'is_active', 'is_promo']
                );
            }
        }

        return $this->successResponse([
            'imported_count' => $count,
        ], "Đã nạp thành công {$count} sản phẩm vào cơ sở dữ liệu.");
    }

    /**
     * POST /api/v1/admin/products/import-allocation
     * Tải lên phân bổ CH cho các sản phẩm (File 5 cột: Mã, Mã cửa hàng, Tình trạng, Từ ngày, Đến ngày)
     */
    public function importAllocation(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file',
        ]);

        $file = $request->file('file');
        $ext = strtolower($file->getClientOriginalExtension());
        $rows = [];

        if ($ext === 'csv' || $ext === 'txt') {
            $content = file_get_contents($file->getRealPath());
            $lines = preg_split("/\r\n|\n|\r/", trim($content));
            foreach ($lines as $line) {
                if (trim($line) !== '') $rows[] = str_getcsv($line);
            }
        } else {
            $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());
            $sheet = $spreadsheet->getActiveSheet();
            $rows = $sheet->toArray(null, true, true, true);
        }

        $count = 0;
        $batch = [];

        foreach ($rows as $r) {
            $vals = array_values(is_array($r) ? $r : str_getcsv($r));
            if (empty($vals) || empty($vals[0]) || empty($vals[1])) continue;

            $code = trim((string)$vals[0]);
            if (stripos($code, 'Mã') !== false || stripos($code, 'Product') !== false) {
                continue;
            }

            $storeCode = trim((string)$vals[1]);
            // Clean decimal store codes e.g. 65043271.0 -> 65043271
            if (str_ends_with($storeCode, '.0')) {
                $storeCode = substr($storeCode, 0, -2);
            }

            $status = isset($vals[2]) && (trim($vals[2]) === '1' || trim($vals[2]) === '1.0' || strtolower(trim($vals[2])) === 'true') ? 1 : 0;
            $startDate = !empty($vals[3]) ? date('Y-m-d', strtotime($vals[3])) : null;
            $endDate = !empty($vals[4]) ? date('Y-m-d', strtotime($vals[4])) : null;

            $batch[] = [
                'product_code' => $code,
                'outlet_id' => $storeCode,
                'status' => $status,
                'start_date' => $startDate,
                'end_date' => $endDate,
            ];
            $count++;
        }

        if (!empty($batch)) {
            $chunks = array_chunk($batch, 500);
            foreach ($chunks as $chunk) {
                DB::table('product_allocations')->insert($chunk);
            }
        }

        return $this->successResponse([
            'imported_count' => $count,
        ], "Đã nạp thành công {$count} bản ghi phân bổ sản phẩm theo cửa hàng.");
    }

    /**
     * POST /api/v1/admin/products/auto-allocate
     * Tự động phân bổ Price Com (sản phẩm) cho từng cửa hàng trong hệ thống
     * Yêu cầu: status = 1, start_date = 2026-11-01, end_date = 2026-12-05
     */
    public function autoAllocate(Request $request): JsonResponse
    {
        $startDate = $request->input('start_date', '2026-11-01');
        $endDate = $request->input('end_date', '2026-12-05');
        $status = (int)$request->input('status', 1);

        // Lấy tất cả mã sản phẩm đang hoạt động
        $productCodes = DB::table('products')->where('is_active', true)->pluck('id')->toArray();
        if (empty($productCodes)) {
            $productCodes = DB::table('products')->pluck('id')->toArray();
        }

        // Lấy tất cả outlet_id đang hoạt động
        $outletIds = DB::table('outlets')->where('is_active', true)->pluck('id')->toArray();
        if (empty($outletIds)) {
            $outletIds = DB::table('outlets')->pluck('id')->toArray();
        }

        if (empty($productCodes) || empty($outletIds)) {
            return $this->errorResponse('Không tìm thấy danh sách sản phẩm hoặc cửa hàng để phân bổ.', 422);
        }

        // Lấy các phân bổ đã tồn tại để tránh insert trùng lặp
        $existing = DB::table('product_allocations')
            ->select('product_code', 'outlet_id')
            ->get();
        $existingSet = [];
        foreach ($existing as $ex) {
            $existingSet[$ex->product_code . '|' . $ex->outlet_id] = true;
        }

        $batch = [];
        $createdCount = 0;
        $now = now();

        foreach ($productCodes as $pCode) {
            foreach ($outletIds as $oId) {
                $key = $pCode . '|' . $oId;
                if (!isset($existingSet[$key])) {
                    $batch[] = [
                        'product_code' => $pCode,
                        'outlet_id' => $oId,
                        'status' => $status,
                        'start_date' => $startDate,
                        'end_date' => $endDate,
                        'created_at' => $now,
                    ];
                    $createdCount++;
                    $existingSet[$key] = true;

                    if (count($batch) >= 500) {
                        DB::table('product_allocations')->insert($batch);
                        $batch = [];
                    }
                }
            }
        }

        if (!empty($batch)) {
            DB::table('product_allocations')->insert($batch);
        }

        $totalAllocations = DB::table('product_allocations')->count();

        return $this->successResponse([
            'newly_allocated' => $createdCount,
            'total_allocations' => $totalAllocations,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'total_products' => count($productCodes),
            'total_outlets' => count($outletIds),
        ], "Tự động phân bổ thành công {$createdCount} liên kết sản phẩm - điểm bán (Áp dụng {$startDate} đến {$endDate}).");
    }

    /**
     * GET /api/v1/admin/products/template
     * Xuất file Excel rỗng chỉ gồm các cột template để nhập danh sách sản phẩm
     */
    public function downloadTemplate()
    {
        $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('sheet_1');
        $headers = [
            'Mã sản phẩm', 'Tên sản phẩm', 'Nhãn hàng', 'Đơn vị tính', 'Giá niêm yết', 'Tình trạng'
        ];
        $sheet->fromArray([$headers], null, 'A1');

        $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, 'products_template.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
