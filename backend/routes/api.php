<?php

use Illuminate\Support\Facades\Route;

// Controllers
use App\Http\Controllers\Api\Auth\AdminAuthController;
use App\Http\Controllers\Api\Auth\UserAuthController;
use App\Http\Controllers\Api\Admin\OutletController;
use App\Http\Controllers\Api\Admin\AuditController;
use App\Http\Controllers\Api\Admin\ToVisitController;
use App\Http\Controllers\Api\Admin\PeriodLockController;
use App\Http\Controllers\Api\Admin\DisputeController;
use App\Http\Controllers\Api\Admin\TargetController;
use App\Http\Controllers\Api\Admin\ProductController;
use App\Http\Controllers\Api\Admin\StaffController;
use App\Http\Controllers\Api\Admin\StaffOrgController;
use App\Http\Controllers\Api\Auditor\SurveyController;
use App\Http\Controllers\Api\Kas\HeiViewController;
use App\Http\Controllers\Api\Kas\KasReviewController;
use App\Http\Controllers\Api\FeedbackController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\PortalAuditSyncController;
use App\Http\Controllers\Api\Admin\ActivityLogController;
use App\Http\Controllers\Api\GeoMapController;

/*
|--------------------------------------------------------------------------
| API Routes - Hệ thống Quản lý Vận hành Merchandising & Theo dõi KPI
| Đơn vị: Smollan Vietnam - Dự án Heineken MOFT
| Tiền tố chung: /api/v1
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    // =========================================================================
    // 1. NHÓM XÁC THỰC & ĐĂNG NHẬP (AUTH APIS)
    // =========================================================================
    Route::prefix('auth')->group(function () {
        // Đăng nhập Hợp nhất (Unified Login: ADMIN, KAS, AUDITOR, CLIENT)
        Route::post('/login', [UserAuthController::class, 'unifiedLogin'])->name('login');

        // Đăng nhập Admin (Super Admin / Ops Manager)
        Route::post('/admin/login', [AdminAuthController::class, 'login']);

        // Đăng nhập Tác nghiệp (KAS_ID, MER_ID, Client)
        Route::post('/user/login', [UserAuthController::class, 'login']);

        // Xác thực Admin
        Route::middleware(['auth:admin'])->prefix('admin')->group(function () {
            Route::get('/me', [AdminAuthController::class, 'me']);
            Route::post('/logout', [AdminAuthController::class, 'logout']);
        });

        // Xác thực User
        Route::middleware(['auth:user'])->prefix('user')->group(function () {
            Route::get('/me', [UserAuthController::class, 'me']);
            Route::post('/logout', [UserAuthController::class, 'logout']);
        });

        // Đổi mật khẩu cá nhân (Admin / KAS / Auditor / Client)
        Route::middleware(['auth:sanctum'])->post('/change-password', [UserAuthController::class, 'changePassword']);
    });

    // =========================================================================
    // 2. NHÓM QUẢN TRỊ ADMIN (OPS MANAGER / SUPER ADMIN) - Guard: admin, user
    // =========================================================================
    // Danh mục Điểm bán (Cho phép đọc để phục vụ tìm kiếm mã CH trên HeiView, KAS Portal & Master Outlets)
    Route::prefix('admin')->group(function () {
        Route::get('/outlets', [OutletController::class, 'index']);
        Route::get('/outlets/export-excel', [OutletController::class, 'exportExcel']);
        Route::get('/outlets/{id}', [OutletController::class, 'show']);

        // Xuất Excel Sản phẩm, ToVisit & Tác vụ (hỗ trợ lọc theo tháng/tỉnh/khu vực/nhóm)
        Route::get('/products/export-excel', [ProductController::class, 'exportExcel']);
        Route::get('/audits/export-excel', [AuditController::class, 'exportExcel']);

        // Quản lý Danh sách Nhân viên (Chỉ cho phép đọc/tải mẫu; Ghi/Sửa/Xóa/Import bắt buộc auth:sanctum bên dưới)
        Route::get('/staffs', [StaffController::class, 'index']);
        Route::get('/staffs/template', [StaffController::class, 'downloadTemplate']);
        Route::get('/staffs/export-excel', [StaffController::class, 'exportExcel']);
    });

    // =========================================================================
    // 2B. BẢN ĐỒ OPENSTREETMAP (NOMINATIM GEOCODING + OSRM MULTI-WAYPOINT ROUTE)
    // =========================================================================
    Route::prefix('geo')->group(function () {
        Route::get('/search', [GeoMapController::class, 'search']);
        Route::get('/reverse', [GeoMapController::class, 'reverse']);
        Route::post('/route', [GeoMapController::class, 'calculateRoute']);
        Route::middleware(['auth:sanctum'])->post('/geocode-outlets', [GeoMapController::class, 'geocodeOutlets']);
    });

    Route::middleware(['auth:sanctum'])->prefix('admin')->group(function () {
        // Ghi / Cập nhật / Xóa / Import nhân viên & tài khoản (Bắt buộc Bearer Token Sanctum)
        Route::post('/staffs', [StaffController::class, 'store']);
        Route::put('/staffs/{id}', [StaffController::class, 'update']);
        Route::delete('/staffs/{id}', [StaffController::class, 'destroy']);
        Route::post('/staffs/import-excel', [StaffController::class, 'importExcel']);
        Route::post('/staffs/bulk-delete', [StaffController::class, 'bulkDelete']);
        // Dashboard Stats thời gian thực
        Route::get('/dashboard-stats', [AuditController::class, 'dashboardStats']);

        // Quản lý Khảo sát (Tác vụ HVN EOE) - FULL CRUD
        Route::get('/audits', [AuditController::class, 'index']);
        Route::get('/audits/{id}', [AuditController::class, 'show']);
        Route::put('/audits/{id}/status', [AuditController::class, 'updateStatus']);
        Route::delete('/audits/{id}', [AuditController::class, 'destroy']);

        // Điểm bán Master Outlets - Ghi / Cập nhật / Xóa / Import Excel (Yêu cầu xác thực)
        Route::post('/outlets', [OutletController::class, 'store']);
        Route::put('/outlets/{id}', [OutletController::class, 'update']);
        Route::delete('/outlets/{id}', [OutletController::class, 'destroy']);
        Route::post('/outlets/import-excel', [OutletController::class, 'importExcel']);
        Route::post('/outlets/bulk-delete', [OutletController::class, 'bulkDelete']);
        Route::get('/outlets/template', [OutletController::class, 'downloadTemplate']);
        Route::get('/products/template', [ProductController::class, 'downloadTemplate']);

        // Cửa hàng làm việc, Chức vụ làm việc & Tổ chức
        Route::get('/staff-stores', [StaffOrgController::class, 'staffStores']);
        Route::post('/staff-stores', [StaffOrgController::class, 'assignStaffStore']);
        Route::delete('/staff-stores/{id}', [StaffOrgController::class, 'removeStaffStore']);
        Route::get('/positions', [StaffOrgController::class, 'positions']);
        Route::post('/positions', [StaffOrgController::class, 'storePosition']);
        Route::put('/positions/{id}', [StaffOrgController::class, 'updatePosition']);
        Route::delete('/positions/{id}', [StaffOrgController::class, 'destroyPosition']);
        Route::get('/organization', [StaffOrgController::class, 'organization']);
        Route::get('/portal/my-stores', [StaffOrgController::class, 'portalMyStores']);
        Route::get('/portal/backup-stores', [StaffOrgController::class, 'portalBackupStores']);
        Route::post('/portal/activate-backup', [StaffOrgController::class, 'activateBackupStore']);

        // Thuật toán Greedy Kế hoạch ToVisit - FULL CRUD
        Route::post('/tovisit/generate', [ToVisitController::class, 'generate']);
        Route::get('/tovisit/plans', [ToVisitController::class, 'index']);
        Route::get('/tovisit/export-excel', [ToVisitController::class, 'exportExcel']);
        Route::post('/tovisit/publish-to-kas', [ToVisitController::class, 'publishToKas']);
        Route::post('/tovisit/plans', [ToVisitController::class, 'store']);
        Route::delete('/tovisit/plans/{id}', [ToVisitController::class, 'destroy']);
        Route::post('/tovisit/bulk-delete', [ToVisitController::class, 'bulkDelete']);
        Route::put('/tovisit/replace-outlet', [ToVisitController::class, 'replaceOutlet']);

        // Khóa kỳ Nghiệm thu (Period Locks) - FULL CRUD
        Route::get('/period-locks', [PeriodLockController::class, 'index']);
        Route::post('/period-locks', [PeriodLockController::class, 'lockPeriod']);
        Route::post('/period-locks/unlock', [PeriodLockController::class, 'unlockPeriod']);
        Route::delete('/period-locks/{id}', [PeriodLockController::class, 'destroy']);
        Route::get('/period-locks/status', [PeriodLockController::class, 'getStatus']);

        // Phán quyết Khiếu nại (Disputes)
        Route::get('/disputes', [DisputeController::class, 'index']);
        Route::put('/disputes/{id}/resolve', [DisputeController::class, 'resolve']);

        // Quản lý Target (KPI & NND)
        Route::get('/targets', [TargetController::class, 'index']);
        Route::get('/targets/nnd', [TargetController::class, 'getNndTargets']);
        Route::post('/targets/import-all-kpi', [TargetController::class, 'importAllKpi']);
        Route::post('/targets/import-nnd', [TargetController::class, 'importNnd']);
        Route::post('/targets/auto-allocate', [TargetController::class, 'autoAllocate']);

        // Quản lý Sản phẩm (Master Product & Phân bổ)
        Route::get('/products', [ProductController::class, 'index']);
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{id}', [ProductController::class, 'update']);
        Route::delete('/products/{id}', [ProductController::class, 'destroy']);
        Route::post('/products/import-master', [ProductController::class, 'importMaster']);
        Route::post('/products/import-allocation', [ProductController::class, 'importAllocation']);
        Route::post('/products/auto-allocate', [ProductController::class, 'autoAllocate']);
        Route::post('/products/bulk-delete', [ProductController::class, 'bulkDelete']);
    });

    // =========================================================================
    // 3. NHÓM KHẢO SÁT HIỆN TRƯỜNG (DÀNH CHO NHÂN VIÊN MER) - Role: AUDITOR
    // =========================================================================
    Route::middleware(['auth:sanctum'])->prefix('survey')->group(function () {
        Route::post('/checkin', [SurveyController::class, 'checkin']);
        Route::post('/upload-photo', [SurveyController::class, 'uploadPhoto']);
        Route::post('/upload-audio', [SurveyController::class, 'uploadAudio']);
        Route::post('/submit', [SurveyController::class, 'submitSurvey']);
    });

    // =========================================================================
    // 4. NHÓM BÁO CÁO HEIVIEW & PHẢN HỒI KAS - Role: KAS, CLIENT, ADMIN
    // =========================================================================
    Route::middleware(['auth:sanctum'])->group(function () {
        Route::prefix('heiview')->group(function () {
            Route::get('/dashboard', [HeiViewController::class, 'getDashboard']);
            Route::get('/stores', [HeiViewController::class, 'getStores']);
            Route::get('/reports/{auditId}', [HeiViewController::class, 'getReportDetail']);
            Route::get('/planogram/{auditId}', [HeiViewController::class, 'getPlanogramDetail']);
            Route::post('/review/{auditId}', [KasReviewController::class, 'submitReview']);
        });

        Route::post('/disputes', [KasReviewController::class, 'createDispute']);
    });

    // =========================================================================
    // 5. NHÓM PHẢN HỒI 2 CHIỀU (KAS <-> KHÁCH HÀNG HEIVIEW <-> ADMIN)
    // =========================================================================
    Route::get('/feedbacks', [FeedbackController::class, 'index']);
    Route::post('/feedbacks', [FeedbackController::class, 'store']);
    Route::middleware(['auth:sanctum'])->delete('/feedbacks/{id}', [FeedbackController::class, 'destroy']);

    // =========================================================================
    // 6. NHÓM CHẤM CÔNG GPS & NHẬN DIỆN KHUÔN MẶT (KAS / MER PORTAL & ADMIN)
    // =========================================================================
    Route::get('/attendances', [AttendanceController::class, 'index']);
    Route::get('/attendances/export-excel', [AttendanceController::class, 'exportExcel']);
    Route::post('/attendances/check-in', [AttendanceController::class, 'checkIn']);
    Route::post('/attendances/{id}/check-out', [AttendanceController::class, 'checkOut']);
    Route::delete('/attendances/{id}', [AttendanceController::class, 'destroy']);

    // =========================================================================
    // 7. ĐỒNG BỘ KHẢO SÁT ĐA THIẾT BỊ (KAS -> ADMIN QC -> HEIVIEW) QUA MYSQL
    // =========================================================================
    Route::get('/portal-audits', [PortalAuditSyncController::class, 'index']);
    Route::get('/portal-audits/export-kpi', [PortalAuditSyncController::class, 'exportKpiReport']);
    Route::get('/portal-audits/{outletId}', [PortalAuditSyncController::class, 'show']);
    Route::post('/portal-audits', [PortalAuditSyncController::class, 'upsert']);
    Route::put('/portal-audits/{outletId}/decision', [PortalAuditSyncController::class, 'decide']);
    Route::delete('/portal-audits/{outletId}', [PortalAuditSyncController::class, 'destroy']);

    // =========================================================================
    // 8. NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG (AUDIT LOGS)
    // =========================================================================
    Route::get('/admin/activity-logs', [ActivityLogController::class, 'index']);
    Route::get('/admin/activity-logs/export', [ActivityLogController::class, 'exportExcel']);

});
