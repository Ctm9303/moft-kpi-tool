<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\BaseApiController;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StaffController extends BaseApiController
{
    /**
     * GET /api/v1/admin/staffs
     * Lấy danh sách nhân viên có phân trang & tìm kiếm
     */
    public function index(Request $request): JsonResponse
    {
        $query = Staff::query();

        // 1. Tìm kiếm tổng hợp theo tên, mã NV, username, phone, email, cmnd
        if ($request->filled('search')) {
            $search = trim($request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'LIKE', "%{$search}%")
                  ->orWhere('staff_code', 'LIKE', "%{$search}%")
                  ->orWhere('username', 'LIKE', "%{$search}%")
                  ->orWhere('phone', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%")
                  ->orWhere('cmnd', 'LIKE', "%{$search}%")
                  ->orWhere('position_title', 'LIKE', "%{$search}%");
            });
        }

        // 2. Lọc theo chức vụ (role_code: MM, CLIENT, QC, KAS, subadmin, PC, SP...)
        if ($request->filled('role_code') && $request->input('role_code') !== 'ALL') {
            $query->where('role_code', $request->input('role_code'));
        }

        // 3. Lọc theo trạng thái đang làm việc (1: đang làm việc, 0: đã nghỉ)
        if ($request->filled('is_working') && $request->input('is_working') !== 'ALL') {
            $query->where('is_working', filter_var($request->input('is_working'), FILTER_VALIDATE_BOOLEAN));
        }

        // 4. Lọc theo tháng tạo / ngày bắt đầu
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $m = trim((string)$request->input('month'));
            $query->where(function ($mq) use ($m) {
                $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                   ->orWhereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]);
            });
        }

        // 4. Phân trang
        $perPage = min((int)$request->input('per_page', 20), 100);
        $staffs = $query->orderBy('id', 'DESC')->paginate($perPage);

        return $this->successResponse($staffs->items(), 'Lấy danh sách nhân viên thành công.', 200, [
            'current_page' => $staffs->currentPage(),
            'per_page' => $staffs->perPage(),
            'total' => $staffs->total(),
            'total_pages' => $staffs->lastPage(),
        ]);
    }

    /**
     * POST /api/v1/admin/staffs
     * Thêm mới 1 nhân viên thủ công & tự động tạo tài khoản đăng nhập
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'staff_code' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9._-]+$/'],
            'full_name' => ['required', 'string', 'min:2', 'max:150'],
            'username' => ['nullable', 'string', 'min:3', 'max:50', 'regex:/^[A-Za-z0-9._-]+$/'],
            'password' => ['required', 'string', 'min:6', 'regex:/^(?=.*[A-Za-z])(?=.*\d).{6,}$/'],
            'cmnd' => ['nullable', 'string', 'regex:/^([0-9]{9}|[0-9]{12}|[A-Za-z][0-9]{7,8})$/'],
            'phone' => ['nullable', 'string', 'regex:/^(0|\+84)[0-9]{9,10}$/'],
            'address' => 'nullable|string|max:255',
            'email' => 'nullable|string|email|max:150',
            'role_code' => 'nullable|string|max:50',
            'position_title' => 'nullable|string|max:100',
            'staff_type' => 'nullable|string|max:50',
            'is_working' => 'nullable|boolean',
            'account_status' => 'nullable|boolean',
            'is_admin' => 'nullable|boolean',
            'work_hours_per_week' => 'nullable|integer|min:0|max:168',
            'birth_date' => 'nullable|date',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'teamlead' => 'nullable|string|max:100',
        ], [
            'staff_code.regex' => 'Mã nhân viên chỉ được chứa chữ cái, chữ số và ký tự . _ -',
            'username.regex' => 'Tài khoản đăng nhập chỉ được chứa chữ cái, chữ số và ký tự . _ -',
            'password.required' => 'Vui lòng nhập mật khẩu (tối thiểu 6 ký tự gồm cả chữ và số).',
            'password.min' => 'Mật khẩu phải có ít nhất 6 ký tự.',
            'password.regex' => 'Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số để đảm bảo bảo mật.',
            'phone.regex' => 'Số điện thoại không hợp lệ (chỉ nhập 10–11 chữ số, bắt đầu bằng 0 hoặc +84).',
            'cmnd.regex' => 'CMND/CCCD/Passport không hợp lệ (CMND 9 số, CCCD 12 số hoặc Passport).',
            'email.email' => 'Địa chỉ email không đúng định dạng.',
        ]);

        $username = $validated['username'] ?? $validated['staff_code'];
        $rawPassword = $validated['password'];
        $roleCode = $validated['role_code'] ?? 'MM';
        $positionTitle = $validated['position_title'] ?? $roleCode;

        DB::beginTransaction();
        try {
            // 1. Tạo hoặc cập nhật Staff
            $staff = Staff::updateOrCreate(
                ['staff_code' => $validated['staff_code']],
                [
                    'full_name' => $validated['full_name'],
                    'cmnd' => $validated['cmnd'] ?? null,
                    'phone' => $validated['phone'] ?? null,
                    'address' => $validated['address'] ?? null,
                    'is_working' => $validated['is_working'] ?? true,
                    'work_hours_per_week' => $validated['work_hours_per_week'] ?? 40,
                    'birth_date' => $validated['birth_date'] ?? null,
                    'start_date' => $validated['start_date'] ?? now()->toDateString(),
                    'end_date' => $validated['end_date'] ?? null,
                    'staff_type' => $validated['staff_type'] ?? 'full_time',
                    'role_code' => $roleCode,
                    'username' => $username,
                    'email' => $validated['email'] ?? null,
                    'is_admin' => $validated['is_admin'] ?? false,
                    'account_status' => $validated['account_status'] ?? true,
                    'password' => Hash::make($rawPassword),
                    'position_title' => $positionTitle,
                    'teamlead' => $validated['teamlead'] ?? null,
                ]
            );

            // 2. Đồng bộ tạo tài khoản trong bảng users (để đăng nhập được tại /login)
            $mapRole = match (strtoupper($roleCode)) {
                'CLIENT', 'DSM', 'SR', 'ASM', 'RCM', 'SS' => 'CLIENT',
                'KAS' => 'KAS',
                'QC', 'SUBADMIN', 'ADMIN' => 'ADMIN',
                default => 'AUDITOR',
            };

            User::updateOrCreate(
                ['username' => $username],
                [
                    'full_name' => $validated['full_name'],
                    'email' => $validated['email'] ?? "{$username}@smollan.com.vn",
                    'phone' => $validated['phone'] ?? null,
                    'role_id' => $mapRole,
                    'status' => ($validated['account_status'] ?? true) ? 'ACTIVE' : 'LOCKED',
                    'password_hash' => Hash::make($rawPassword),
                ]
            );

            DB::commit();
            return $this->successResponse($staff, "Đã tạo tài khoản và nhân viên {$staff->full_name} ({$staff->staff_code}) thành công!");
        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse("Lỗi tạo nhân viên: " . $e->getMessage(), 500);
        }
    }

    /**
     * PUT /api/v1/admin/staffs/{id}
     * Cập nhật thông tin nhân viên
     */
    public function update(Request $request, $id): JsonResponse
    {
        $staff = Staff::find($id);
        if (!$staff) {
            return $this->errorResponse("Không tìm thấy nhân viên với ID {$id}", 404);
        }

        $validated = $request->validate([
            'full_name' => ['sometimes', 'required', 'string', 'min:2', 'max:150'],
            'cmnd' => ['nullable', 'string', 'regex:/^([0-9]{9}|[0-9]{12}|[A-Za-z][0-9]{7,8})$/'],
            'phone' => ['nullable', 'string', 'regex:/^(0|\+84)[0-9]{9,10}$/'],
            'address' => 'nullable|string|max:255',
            'email' => 'nullable|string|email|max:150',
            'role_code' => 'nullable|string|max:50',
            'position_title' => 'nullable|string|max:100',
            'staff_type' => 'nullable|string|max:50',
            'is_working' => 'nullable|boolean',
            'account_status' => 'nullable|boolean',
            'is_admin' => 'nullable|boolean',
            'password' => ['nullable', 'string', 'min:6', 'regex:/^(?=.*[A-Za-z])(?=.*\d).{6,}$/'],
            'end_date' => 'nullable|date',
            'teamlead' => 'nullable|string|max:100',
        ], [
            'password.min' => 'Mật khẩu mới phải có ít nhất 6 ký tự.',
            'password.regex' => 'Mật khẩu mới phải chứa ít nhất 1 chữ cái và 1 chữ số.',
            'phone.regex' => 'Số điện thoại không hợp lệ (chỉ nhập 10–11 chữ số, bắt đầu bằng 0 hoặc +84).',
            'cmnd.regex' => 'CMND/CCCD/Passport không hợp lệ (CMND 9 số, CCCD 12 số hoặc Passport).',
            'email.email' => 'Địa chỉ email không đúng định dạng.',
        ]);

        $newHashedPassword = null;
        if (!empty($validated['password'])) {
            $newHashedPassword = Hash::make($validated['password']);
            $validated['password'] = $newHashedPassword;
        } else {
            unset($validated['password']);
        }

        $staff->update($validated);

        // Đồng bộ đầy đủ mật khẩu, thông tin & trạng thái tài khoản sang bảng users
        $userSync = [];
        if (isset($validated['full_name'])) $userSync['full_name'] = $validated['full_name'];
        if (array_key_exists('email', $validated) && !empty($validated['email'])) $userSync['email'] = $validated['email'];
        if (array_key_exists('phone', $validated)) $userSync['phone'] = $validated['phone'];
        if ($newHashedPassword !== null) $userSync['password_hash'] = $newHashedPassword;
        if (isset($validated['account_status'])) {
            $userSync['status'] = $validated['account_status'] ? 'ACTIVE' : 'LOCKED';
        }
        if (!empty($userSync)) {
            User::where('username', $staff->username)->update($userSync);
        }

        return $this->successResponse($staff, "Đã cập nhật thông tin nhân viên {$staff->full_name}!");
    }

    /**
     * DELETE /api/v1/admin/staffs/{id}
     * Xóa nhân viên
     */
    public function destroy($id): JsonResponse
    {
        $staff = Staff::find($id);
        if (!$staff) {
            return $this->errorResponse("Không tìm thấy nhân viên", 404);
        }

        $username = $staff->username;
        $name = $staff->full_name;

        DB::beginTransaction();
        try {
            $staff->delete();
            User::where('username', $username)->delete();
            DB::commit();
            return $this->successResponse(null, "Đã xóa nhân viên {$name} ({$username}) khỏi hệ thống.");
        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse("Lỗi xóa nhân viên: " . $e->getMessage(), 500);
        }
    }

    /**
     * POST /api/v1/admin/staffs/import-excel
     * Nhập danh sách nhân sự từ file CSV / Excel template 19 cột
     */
    public function importExcel(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file',
        ]);

        $file = $request->file('file');
        $path = $file->getRealPath();

        $rows = [];
        if (($handle = fopen($path, 'r')) !== false) {
            // Đọc BOM nếu có
            $bom = fread($handle, 3);
            if ($bom !== "\xEF\xBB\xBF") {
                rewind($handle);
            }

            while (($data = fgetcsv($handle, 4096, ',')) !== false) {
                $rows[] = $data;
            }
            fclose($handle);
        }

        if (empty($rows)) {
            return $this->errorResponse("Tệp tin rỗng hoặc không thể đọc định dạng CSV.", 422);
        }

        // Bỏ qua dòng tiêu đề và dòng template mẫu nếu có
        $headers = array_map('trim', $rows[0]);
        $dataRows = array_slice($rows, 1);

        $importedCount = 0;
        $updatedCount = 0;

        DB::beginTransaction();
        try {
            foreach ($dataRows as $row) {
                if (empty($row) || count($row) < 2) continue;

                $staffCode = trim($row[0] ?? '');
                $fullName = trim($row[1] ?? '');

                // Bỏ qua dòng template trống (,,,,0,,,,) hoặc header lặp lại
                if (empty($staffCode) || empty($fullName) || $staffCode === 'Mã nhân viên') {
                    continue;
                }

                $cmnd = trim($row[2] ?? '') ?: null;
                $phone = trim($row[3] ?? '') ?: null;
                $address = trim($row[4] ?? '') ?: null;

                // Tìm vị trí của loại nhân viên (full_time / part_time / client_view)
                $typeIdx = -1;
                foreach ($row as $idx => $val) {
                    $v = strtolower(trim($val));
                    if (in_array($v, ['full_time', 'full time', 'part_time', 'part time', 'client_view'])) {
                        $typeIdx = $idx;
                        break;
                    }
                }

                if ($typeIdx !== -1) {
                    $staffType = trim($row[$typeIdx]);
                    $roleCode = trim($row[$typeIdx + 1] ?? 'MM') ?: 'MM';
                    $username = trim($row[$typeIdx + 2] ?? '') ?: $staffCode;
                    $email = trim($row[$typeIdx + 3] ?? '') ?: "{$username}@smollan.com.vn";
                    $isAdmin = in_array(strtolower(trim($row[$typeIdx + 4] ?? '0')), ['true', '1']);
                    $accountStatus = in_array(strtolower(trim($row[$typeIdx + 5] ?? 'true')), ['true', '1']);
                    $rawPassword = trim($row[$typeIdx + 6] ?? '') ?: $username;
                    $endDate = trim($row[$typeIdx - 1] ?? '') ?: null;
                    if (!preg_match('/^\d{4}-\d{2}-\d{2}/', $endDate)) {
                        $endDate = null;
                    }
                } else {
                    $staffType = trim($row[10] ?? 'full_time') ?: 'full_time';
                    $roleCode = trim($row[11] ?? 'MM') ?: 'MM';
                    $username = trim($row[12] ?? '') ?: $staffCode;
                    $email = trim($row[13] ?? '') ?: "{$username}@smollan.com.vn";
                    $isAdmin = in_array(strtolower(trim($row[14] ?? '0')), ['1', 'true']);
                    $accountStatus = in_array(strtolower(trim($row[15] ?? 'true')), ['1', 'true', 'active']);
                    $rawPassword = trim($row[16] ?? '') ?: $username;
                    $endDate = null;
                }

                $isWorking = $endDate ? false : true;
                foreach (array_slice($row, 5, 3) as $chk) {
                    if (strtolower(trim($chk)) === 'false') $isWorking = false;
                    if (strtolower(trim($chk)) === 'true') $isWorking = true;
                }
                if ($endDate) $isWorking = false;

                $positionTitle = trim($row[count($row) - 2] ?? '') ?: $roleCode;
                $teamlead = trim($row[count($row) - 1] ?? '') ?: null;

                // Cập nhật hoặc tạo mới
                $existing = Staff::where('staff_code', $staffCode)->first();
                if ($existing) {
                    $existing->update([
                        'full_name' => $fullName,
                        'cmnd' => $cmnd,
                        'phone' => $phone,
                        'address' => $address,
                        'is_working' => $isWorking,
                        'work_hours_per_week' => 40,
                        'end_date' => $endDate,
                        'staff_type' => $staffType,
                        'role_code' => $roleCode,
                        'username' => $username,
                        'email' => $email,
                        'is_admin' => $isAdmin,
                        'account_status' => $accountStatus,
                        'position_title' => $positionTitle,
                        'teamlead' => $teamlead,
                    ]);
                    $updatedCount++;
                } else {
                    Staff::create([
                        'staff_code' => $staffCode,
                        'full_name' => $fullName,
                        'cmnd' => $cmnd,
                        'phone' => $phone,
                        'address' => $address,
                        'is_working' => $isWorking,
                        'work_hours_per_week' => 40,
                        'end_date' => $endDate,
                        'staff_type' => $staffType,
                        'role_code' => $roleCode,
                        'username' => $username,
                        'email' => $email,
                        'is_admin' => $isAdmin,
                        'account_status' => $accountStatus,
                        'password' => Hash::make($rawPassword),
                        'position_title' => $positionTitle,
                        'teamlead' => $teamlead,
                    ]);
                    $importedCount++;
                }

                // Tự động đồng bộ sang bảng users để nhân sự có thể đăng nhập ngay
                $mapRole = match (strtoupper($roleCode)) {
                    'CLIENT', 'DSM', 'SR', 'ASM', 'RCM', 'SS' => 'CLIENT',
                    'KAS' => 'KAS',
                    'QC', 'SUBADMIN', 'ADMIN' => 'ADMIN',
                    default => 'AUDITOR',
                };

                User::updateOrCreate(
                    ['username' => $username],
                    [
                        'full_name' => $fullName,
                        'email' => $email,
                        'phone' => $phone,
                        'role_id' => $mapRole,
                        'status' => $accountStatus ? 'ACTIVE' : 'LOCKED',
                        'password_hash' => Hash::make($rawPassword),
                    ]
                );
            }

            DB::commit();
            return $this->successResponse([
                'imported' => $importedCount,
                'updated' => $updatedCount,
                'total' => $importedCount + $updatedCount,
            ], "Nhập danh sách thành công: Thêm mới {$importedCount} nhân sự, Cập nhật {$updatedCount} nhân sự.");
        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse("Lỗi nạp file: " . $e->getMessage(), 500);
        }
    }

    /**
     * POST /api/v1/admin/staffs/bulk-delete
     * Hỗ trợ SELECTED, FILTERED (tháng/chức vụ/trạng thái/tìm mã), ALL + dry_run xem trước (luôn bảo vệ Admin)
     */
    public function bulkDelete(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'scope' => 'required|in:ALL,MONTH,FILTERED,SELECTED',
            'dry_run' => 'nullable|boolean',
            'ids' => 'nullable|array',
            'month' => 'nullable|string',
            'search' => 'nullable|string',
            'role_code' => 'nullable|string',
            'is_working' => 'nullable|string',
        ]);

        $currentUsername = $request->user()?->username ?? '';
        $query = Staff::where('is_admin', false)->where('username', '!=', 'admin');
        if ($currentUsername !== '') {
            $query->where('username', '!=', $currentUsername);
        }

        $scope = $validated['scope'];
        if ($scope === 'SELECTED') {
            $idsIn = array_values(array_filter($validated['ids'] ?? []));
            if (empty($idsIn)) {
                return $this->errorResponse('Vui lòng tick chọn ít nhất 1 nhân viên cần xóa.', 422);
            }
            $query->whereIn('id', $idsIn);
        } elseif ($scope === 'FILTERED' || $scope === 'MONTH') {
            $hasAnyFilter = false;
            if (!empty($validated['search'])) {
                $s = trim($validated['search']);
                $query->where(fn($q) => $q->where('staff_code', 'LIKE', "%{$s}%")->orWhere('full_name', 'LIKE', "%{$s}%")->orWhere('username', 'LIKE', "%{$s}%"));
                $hasAnyFilter = true;
            }
            if (!empty($validated['month']) && $validated['month'] !== 'ALL') {
                $m = trim($validated['month']);
                $query->where(function ($mq) use ($m) {
                    $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])
                       ->orWhereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]);
                });
                $hasAnyFilter = true;
            }
            if (!empty($validated['role_code']) && $validated['role_code'] !== 'ALL') {
                $query->where('role_code', $validated['role_code']);
                $hasAnyFilter = true;
            }
            if (isset($validated['is_working']) && $validated['is_working'] !== '' && $validated['is_working'] !== 'ALL') {
                $query->where('is_working', filter_var($validated['is_working'], FILTER_VALIDATE_BOOLEAN));
                $hasAnyFilter = true;
            }
            if (!$hasAnyFilter) {
                return $this->errorResponse('Vui lòng chọn ít nhất 1 điều kiện lọc (Tháng, Chức vụ, Trạng thái hoặc Mã NV).', 422);
            }
        }

        if (!empty($validated['dry_run'])) {
            $matchedCount = (clone $query)->count();
            $samples = (clone $query)->limit(5)->get(['id', 'staff_code', 'full_name', 'role_code'])->map(fn($st) => [
                'id' => (string)$st->id,
                'label' => "{$st->staff_code} — {$st->full_name}" . ($st->role_code ? " ({$st->role_code})" : ''),
            ])->values();
            return $this->successResponse([
                'matched_count' => $matchedCount,
                'sample_items' => $samples,
            ], "Tìm thấy {$matchedCount} nhân viên khớp điều kiện (đã loại trừ tài khoản Admin).");
        }

        $deletedCount = DB::transaction(function () use ($query) {
            $targets = $query->get(['id', 'username', 'staff_code']);
            if ($targets->isEmpty()) return 0;

            $ids = $targets->pluck('id')->all();
            $usernames = $targets->pluck('username')->filter()->all();
            $codes = $targets->pluck('staff_code')->filter()->all();

            DB::table('store_assignments')->whereIn('staff_code', $codes)->delete();
            if (!empty($usernames)) {
                User::whereIn('username', $usernames)->where('username', '!=', 'admin')->delete();
            }
            return Staff::whereIn('id', $ids)->delete();
        });

        \App\Services\ActivityLogger::log($request, 'BULK_DELETE', 'STAFFS', $scope, "Xóa {$deletedCount} nhân sự theo chế độ {$scope} (bảo vệ Admin).");

        $msg = $deletedCount > 0
            ? "Đã xóa {$deletedCount} nhân sự (đã bảo vệ tài khoản Admin)."
            : "Không có nhân sự nào khớp điều kiện đã chọn.";
        return $this->successResponse(['deleted_count' => $deletedCount], $msg);
    }

    /**
     * GET /api/v1/admin/staffs/export-excel
     * Xuất danh sách nhân sự ra file CSV theo bộ lọc Tháng / Chức vụ / Trạng thái (vẫn xuất header khi 0 dòng)
     */
    public function exportExcel(Request $request): StreamedResponse
    {
        $query = Staff::orderBy('id', 'DESC');
        if ($request->filled('search')) {
            $s = trim((string)$request->input('search'));
            $query->where(fn($q) => $q->where('full_name', 'LIKE', "%{$s}%")->orWhere('staff_code', 'LIKE', "%{$s}%")->orWhere('username', 'LIKE', "%{$s}%"));
        }
        if ($request->filled('role_code') && $request->input('role_code') !== 'ALL') {
            $query->where('role_code', $request->input('role_code'));
        }
        if ($request->filled('is_working') && $request->input('is_working') !== 'ALL') {
            $query->where('is_working', filter_var($request->input('is_working'), FILTER_VALIDATE_BOOLEAN));
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $m = trim((string)$request->input('month'));
            $query->where(fn($mq) => $mq->whereRaw("DATE_FORMAT(created_at, '%Y-%m') = ?", [$m])->orWhereRaw("DATE_FORMAT(start_date, '%Y-%m') = ?", [$m]));
        }
        $rows = $query->get();
        $rowCount = $rows->count();

        $fileName = 'staffs-' . date('Y-m-d_His') . '.csv';

        return new StreamedResponse(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fputs($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Mã nhân viên', 'Tên nhân viên', 'CMND', 'SDT', 'Địa chỉ', 'Đang làm việc',
                'Giờ làm việc/tuần', 'Ngày sinh', 'Ngày bắt đầu', 'Ngày nghỉ việc', 'Loại nhân viên',
                'Chức vụ', 'Tài khoản', 'Email', 'Tài khoản quản trị', 'Tình trạng tài khoản',
                'Mật khẩu', 'Ngày tạo', 'Cập nhật', 'positionTitle', 'Teamlead',
            ]);

            foreach ($rows as $s) {
                fputcsv($handle, [
                    $s->staff_code,
                    $s->full_name,
                    $s->cmnd ?? '',
                    $s->phone ?? '',
                    $s->address ?? '',
                    $s->is_working ? 'true' : 'false',
                    $s->work_hours_per_week ?? '',
                    $s->birth_date ? $s->birth_date->format('Y-m-d') : '',
                    $s->start_date ? $s->start_date->format('Y-m-d') : '',
                    $s->end_date ? $s->end_date->format('Y-m-d') : '',
                    $s->staff_type,
                    $s->role_code,
                    $s->username,
                    $s->email ?? '',
                    $s->is_admin ? 'true' : '',
                    $s->account_status ? 'true' : 'false',
                    '',
                    $s->created_at ? $s->created_at->toIso8601String() : '',
                    $s->updated_at ? $s->updated_at->toIso8601String() : '',
                    $s->position_title ?? '',
                    $s->teamlead ?? '',
                ]);
            }

            fclose($handle);
        }, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }

    /**
     * GET /api/v1/admin/staffs/template
     * Tải file mẫu 19 cột chuẩn để người dùng nhập liệu
     */
    public function downloadTemplate(): StreamedResponse
    {
        return new StreamedResponse(function () {
            $handle = fopen('php://output', 'w');
            fputs($handle, "\xEF\xBB\xBF");

            // Header 19 cột theo file download template
            fputcsv($handle, [
                'Mã nhân viên',
                'Tên nhân viên',
                'CMND',
                'SDT',
                'Địa chỉ',
                'Đang làm việc',
                'Giờ làm việc/tuần',
                'Ngày sinh',
                'Ngày bắt đầu',
                'Ngày nghỉ việc',
                'Loại nhân viên',
                'Chức vụ',
                'Tài khoản',
                'Email',
                'Tài khoản quản trị',
                'Tình trạng tài khoản',
                'Mật khẩu',
                'positionTitle',
                'Teamlead',
            ]);

            // Dòng mẫu rỗng theo đúng file download
            fputcsv($handle, [
                '', '', '', '', '', '1', '40', '', date('Y-m-d'), '', 'full_time', 'MM', '', '', '0', '1', '', '(MM) Male-Mer', '',
            ]);

            fclose($handle);
        }, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="staffs_template.csv"',
        ]);
    }
}
