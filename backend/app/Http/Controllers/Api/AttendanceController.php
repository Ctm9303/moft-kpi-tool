<?php

namespace App\Http\Controllers\Api;

use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AttendanceController extends BaseApiController
{
    /**
     * GET /api/v1/attendances?staff_username=...&month=YYYY-MM
     * Lấy trạng thái chấm công hiện tại (ca đang chạy) và lịch sử chấm công
     */
    public function index(Request $request): JsonResponse
    {
        $query = DB::table('staff_attendances')->orderBy('checkin_at', 'desc');

        if ($request->filled('staff_username')) {
            $query->where('staff_username', (string)$request->input('staff_username'));
        }
        if ($request->filled('status') && $request->input('status') !== 'ALL') {
            $query->where('status', strtoupper((string)$request->input('status')));
        }
        if ($request->filled('search')) {
            $s = '%' . trim((string)$request->input('search')) . '%';
            $query->where(function ($q) use ($s) {
                $q->where('staff_username', 'LIKE', $s)
                  ->orWhere('staff_name', 'LIKE', $s)
                  ->orWhere('gps_note', 'LIKE', $s);
            });
        }
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $month = (string)$request->input('month');
            $query->whereRaw("DATE_FORMAT(work_date, '%Y-%m') = ?", [$month]);
        }

        $rows = $query->limit(300)->get();
        $activeSession = $rows->firstWhere('status', 'WORKING');
        $todayStr = Carbon::now('Asia/Ho_Chi_Minh')->toDateString();
        $todayCompleted = $rows->first(fn($r) => $r->work_date === $todayStr && $r->status === 'COMPLETED');

        return $this->successResponse([
            'active_session' => $activeSession,
            'today_completed' => $todayCompleted,
            'history' => $rows->values(),
        ], 'Tải dữ liệu chấm công thành công.');
    }

    /**
     * POST /api/v1/attendances/check-in
     * Xác nhận Check-in kèm tọa độ GPS chống gian lận & ảnh khuôn mặt
     */
    public function checkIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'staff_username' => 'nullable|string|max:100',
            'staff_name' => 'nullable|string|max:150',
            'checkin_lat' => 'required|numeric|between:-90,90',
            'checkin_lng' => 'required|numeric|between:-180,180',
            'checkin_accuracy' => 'nullable|numeric|min:0',
            'gps_verified' => 'nullable|boolean',
            'gps_note' => 'nullable|string|max:255',
            'face_image' => 'required|string|min:20',
        ], [
            'checkin_lat.required' => 'Thiếu vĩ độ GPS xác thực.',
            'checkin_lng.required' => 'Thiếu kinh độ GPS xác thực.',
            'face_image.required' => 'Vui lòng chụp hoặc tải lên ảnh khuôn mặt để hoàn tất Check-in.',
        ]);

        $authUser = $request->user();
        $username = ($validated['staff_username'] ?? null)
            ?: ($authUser->username ?? 'kas_field');
        $staffName = ($validated['staff_name'] ?? null)
            ?: ($authUser->full_name ?? $authUser->name ?? $username);

        // Kiểm tra xem nhân viên đang có ca làm việc chưa Check-out không
        $existingWorking = DB::table('staff_attendances')
            ->where('staff_username', $username)
            ->where('status', 'WORKING')
            ->first();

        if ($existingWorking) {
            return $this->errorResponse('Bạn đang trong ca làm việc chưa Check-out. Vui lòng Check-out trước khi tạo ca mới.', 409);
        }

        $now = Carbon::now('Asia/Ho_Chi_Minh');

        // Tự động chuyển tọa độ GPS -> Địa chỉ thực tế (Nominatim) nếu client chưa gửi địa chỉ chi tiết
        $gpsNote = trim((string)($validated['gps_note'] ?? ''));
        if ($gpsNote === '' || stripos($gpsNote, 'GPS chuẩn') === 0 || stripos($gpsNote, 'Tọa độ') === 0) {
            $rev = GeoMapController::reverseGeocodeHelper((float)$validated['checkin_lat'], (float)$validated['checkin_lng']);
            if ($rev && !empty($rev['short_address'])) {
                $gpsNote = $rev['short_address'];
            }
        }

        $id = DB::table('staff_attendances')->insertGetId([
            'staff_username' => $username,
            'staff_name' => $staffName,
            'work_date' => $now->toDateString(),
            'checkin_at' => $now->toDateTimeString(),
            'checkout_at' => null,
            'duration_seconds' => 0,
            'checkin_lat' => $validated['checkin_lat'],
            'checkin_lng' => $validated['checkin_lng'],
            'checkin_accuracy' => $validated['checkin_accuracy'] ?? null,
            'gps_verified' => isset($validated['gps_verified']) ? ($validated['gps_verified'] ? 1 : 0) : 1,
            'gps_note' => $gpsNote ?: null,
            'face_image' => $validated['face_image'],
            'status' => 'WORKING',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $row = DB::table('staff_attendances')->where('id', $id)->first();
        $locSummary = $gpsNote ?: "({$validated['checkin_lat']}, {$validated['checkin_lng']})";
        ActivityLogger::log(
            $request,
            'CHECK_IN',
            'ATTENDANCE',
            (string)$id,
            "{$staffName} ({$username}) đã Check-in tại {$locSummary}.",
            $username,
            'KAS'
        );
        return $this->successResponse($row, 'Check-in thành công! Hệ thống bắt đầu tính giờ làm việc.', 201);
    }

    /**
     * POST /api/v1/attendances/{id}/check-out
     * Kết thúc ca làm việc, tính tổng thời lượng (giây) và lưu vào lịch sử
     */
    public function checkOut(Request $request, $id): JsonResponse
    {
        $row = DB::table('staff_attendances')->where('id', (int)$id)->first();
        if (!$row) {
            return $this->errorResponse('Không tìm thấy phiên chấm công.', 404);
        }
        if ($row->status === 'COMPLETED') {
            return $this->errorResponse('Phiên chấm công này đã Check-out trước đó.', 400);
        }

        $now = Carbon::now('Asia/Ho_Chi_Minh');
        $checkinTime = Carbon::parse($row->checkin_at, 'Asia/Ho_Chi_Minh');
        $durationSeconds = max(1, (int)$checkinTime->diffInSeconds($now));

        DB::table('staff_attendances')->where('id', (int)$id)->update([
            'checkout_at' => $now->toDateTimeString(),
            'duration_seconds' => $durationSeconds,
            'checkout_lat' => $request->input('checkout_lat'),
            'checkout_lng' => $request->input('checkout_lng'),
            'status' => 'COMPLETED',
            'updated_at' => $now,
        ]);

        $updated = DB::table('staff_attendances')->where('id', (int)$id)->first();
        ActivityLogger::log(
            $request,
            'CHECK_OUT',
            'ATTENDANCE',
            (string)$id,
            "{$row->staff_name} ({$row->staff_username}) đã Check-out (Tổng thời gian: {$durationSeconds} giây).",
            $row->staff_username,
            'KAS'
        );
        return $this->successResponse($updated, 'Check-out hoàn tất! Đã lưu tổng thời gian làm việc vào lịch sử.');
    }

    /**
     * GET /api/v1/attendances/export-excel?month=YYYY-MM&status=ALL
     * Xuất bảng chấm công Excel/CSV cho Admin
     */
    public function exportExcel(Request $request)
    {
        $query = DB::table('staff_attendances')->orderBy('checkin_at', 'desc');
        if ($request->filled('month') && $request->input('month') !== 'ALL') {
            $query->whereRaw("DATE_FORMAT(work_date, '%Y-%m') = ?", [(string)$request->input('month')]);
        }
        if ($request->filled('status') && $request->input('status') !== 'ALL') {
            $query->where('status', strtoupper((string)$request->input('status')));
        }
        if ($request->filled('search')) {
            $s = '%' . trim((string)$request->input('search')) . '%';
            $query->where(function ($q) use ($s) {
                $q->where('staff_username', 'LIKE', $s)
                  ->orWhere('staff_name', 'LIKE', $s);
            });
        }
        $rows = $query->get();
        $rowCount = $rows->count();

        $filename = 'BangChamCong_KAS_' . date('Y-m-d_His') . '.csv';
        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['STT', 'Tài khoản', 'Họ và tên', 'Ngày làm việc', 'Giờ Check-in', 'Giờ Check-out', 'Tổng thời gian (giờ)', 'GPS Lat', 'GPS Lng', 'Sai số GPS (m)', 'Ghi chú GPS', 'Trạng thái']);
            foreach ($rows as $i => $r) {
                $hours = round(((int)$r->duration_seconds) / 3600, 2);
                fputcsv($out, [
                    $i + 1,
                    $r->staff_username,
                    $r->staff_name,
                    $r->work_date,
                    $r->checkin_at,
                    $r->checkout_at ?? 'Chưa check-out',
                    $hours,
                    $r->checkin_lat ?? '',
                    $r->checkin_lng ?? '',
                    $r->checkin_accuracy ?? '',
                    $r->gps_note ?? '',
                    $r->status === 'COMPLETED' ? 'Hoàn tất' : 'Đang trong ca',
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'X-Row-Count' => (string)$rowCount,
            'Access-Control-Expose-Headers' => 'X-Row-Count, Content-Disposition',
        ]);
    }

    /**
     * DELETE /api/v1/attendances/{id}
     */
    public function destroy($id): JsonResponse
    {
        $deleted = DB::table('staff_attendances')->where('id', (int)$id)->delete();
        if (!$deleted) {
            return $this->errorResponse('Không tìm thấy bản ghi chấm công.', 404);
        }
        return $this->successResponse(null, 'Đã xóa bản ghi chấm công.');
    }
}
