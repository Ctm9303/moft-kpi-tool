-- ==============================================================================
-- HỆ THỐNG QUẢN LÝ VẬN HÀNH MERCHANDISING & THEO DÕI KPI TẠI ĐIỂM BÁN LẺ
-- Đơn vị ứng dụng: Smollan Vietnam (Chuyên biệt dự án MOFT - Heineken Vietnam)
-- CSDL: MySQL 8.x / MariaDB (Tương thích 100% với phpMyAdmin)
-- Bảng mã: utf8mb4_unicode_ci
-- Ghi chú kiến trúc:
--   1. Tập trung 100% vào dự án MOFT (Heineken, Tiger, Bia Việt, Larue), bỏ Sanofi.
--   2. TÁCH BIỆT 2 BẢNG QUẢN TRỊ & VẬN HÀNH:
--      - Bảng `admins`: Dành riêng cho Super Admin & Ops Manager (quản trị, nạp Excel, mở khóa kỳ, xử lý khiếu nại).
--      - Bảng `users`: Dành riêng cho 3 phân quyền tác nghiệp thị trường (KAS, AUDITOR/MER, CLIENT).
--   3. Bỏ toàn bộ dữ liệu INSERT tĩnh (hard-code) của cửa hàng (outlets).
--      Dữ liệu cửa hàng, kế hoạch ToVisit và KPI được nạp ĐỘNG từ file Excel người dùng tải lên.
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `smollan_moft_merchandising_db`
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `smollan_moft_merchandising_db`;

-- Tắt kiểm tra khóa ngoại tạm thời để tránh xung đột khi DROP/CREATE bảng
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `period_locks`;
DROP TABLE IF EXISTS `disputes`;
DROP TABLE IF EXISTS `coolers`;
DROP TABLE IF EXISTS `audit_results`;
DROP TABLE IF EXISTS `ai_detected_items`;
DROP TABLE IF EXISTS `audit_photos`;
DROP TABLE IF EXISTS `audits`;
DROP TABLE IF EXISTS `tovisit_plans`;
DROP TABLE IF EXISTS `kpi_targets`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `merchandisers`;
DROP TABLE IF EXISTS `outlets`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `roles`;
DROP TABLE IF EXISTS `admins`;

SET FOREIGN_KEY_CHECKS = 1;

-- ==============================================================================
-- 1. BẢNG QUẢN TRỊ VIÊN HỆ THỐNG (admins) - TÁCH BIỆT ĐỘC LẬP
-- Quản lý toàn bộ quyền vận hành cao cấp: Ops Manager, Super Admin
-- ==============================================================================
CREATE TABLE `admins` (
  `id` INT AUTO_INCREMENT NOT NULL COMMENT 'Mã Admin (PK)',
  `username` VARCHAR(50) NOT NULL COMMENT 'Tên đăng nhập quản trị',
  `email` VARCHAR(100) NOT NULL COMMENT 'Email công vụ Smollan',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'Mật khẩu băm (bcrypt)',
  `full_name` VARCHAR(100) NOT NULL COMMENT 'Họ và tên người quản trị',
  `phone` VARCHAR(20) NULL COMMENT 'Số điện thoại',
  `admin_level` ENUM('SUPER_ADMIN', 'OPS_MANAGER') NOT NULL DEFAULT 'OPS_MANAGER' COMMENT 'Cấp bậc quản trị',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1: Hoạt động, 0: Khóa tài khoản',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_username` (`username`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tài khoản quản trị viên và điều hành (Ops Manager/Super Admin)';

-- ==============================================================================
-- 2. BẢNG PHÂN QUYỀN TÁC NGHIỆP (roles)
-- Chỉ áp dụng cho 3 đối tượng người dùng nghiệp vụ hiện trường & khách hàng
-- ==============================================================================
CREATE TABLE `roles` (
  `id` VARCHAR(20) NOT NULL COMMENT 'Mã vai trò (KAS, AUDITOR, CLIENT)',
  `role_name` VARCHAR(100) NOT NULL COMMENT 'Tên hiển thị vai trò',
  `description` VARCHAR(255) NULL COMMENT 'Mô tả quyền hạn nghiệp vụ',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh mục vai trò nghiệp vụ (KAS, AUDITOR, CLIENT)';

-- ==============================================================================
-- 3. BẢNG TÀI KHOẢN NGƯỜI DÙNG TÁC NGHIỆP (users)
-- Đăng nhập bằng mã username: KAS_ID (MK: KAS_ID), MER_ID (MK: MER_ID), client1/2... (MK: 1111111)
-- ==============================================================================
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT NOT NULL COMMENT 'Mã người dùng (PK)',
  `username` VARCHAR(50) NOT NULL COMMENT 'Mã đăng nhập hệ thống: KAS_ID, MER_ID, client1, client2...',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'Mật khẩu băm (bcrypt)',
  `full_name` VARCHAR(100) NOT NULL COMMENT 'Họ và tên người dùng',
  `email` VARCHAR(100) NULL COMMENT 'Email liên hệ (nếu có)',
  `phone` VARCHAR(20) NULL COMMENT 'Số điện thoại liên hệ',
  `role_id` VARCHAR(20) NOT NULL COMMENT 'Khóa ngoại trỏ sang roles (KAS, AUDITOR, CLIENT)',
  `status` ENUM('ACTIVE', 'LOCKED') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Trạng thái tài khoản',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `fk_users_roles` (`role_id`),
  CONSTRAINT `fk_users_roles` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tài khoản người dùng tác nghiệp thị trường (KAS_ID, MER_ID, CLIENT)';

-- ==============================================================================
-- 4. BẢNG DANH MỤC ĐIỂM BÁN (outlets)
-- 👉 DỮ LIỆU ĐƯỢC NẠP ĐỘNG 100% TỪ FILE EXCEL NGƯỜI DÙNG UPLOAD (KHÔNG HARD-CODE)
--    Hỗ trợ phân nhóm kênh: Hyper, Super, CVS/Mini và tọa độ GPS
-- ==============================================================================
CREATE TABLE `outlets` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã cửa hàng / Outlet_ID từ tệp nguồn khách hàng',
  `name` VARCHAR(255) NOT NULL COMMENT 'Tên điểm bán (Ví dụ: CO.OPXTRA TAN PHONG, TOPS MARKET AN PHU...)',
  `account` VARCHAR(100) NOT NULL COMMENT 'Chuỗi phân phối chuẩn (CO.OPMART, WINMART, GO, TOPS, CIRCLE_K...)',
  `tier` ENUM('PLATINUM', 'GOLD', 'SILVER', 'BRONZE') NOT NULL COMMENT 'Phân hạng cửa hàng',
  `segment` ENUM('HYPER', 'SUPER', 'CVS') NOT NULL COMMENT 'Kênh: Hyper (Đại siêu thị), Super (Siêu thị), CVS (Mini/CVS)',
  `address` VARCHAR(255) NULL COMMENT 'Địa chỉ số nhà, tên đường',
  `ward` VARCHAR(100) NULL COMMENT 'Phường / Xã',
  `district` VARCHAR(100) NULL COMMENT 'Quận / Huyện',
  `province` VARCHAR(100) NOT NULL COMMENT 'Tỉnh / Thành phố chuẩn hóa',
  `area_id` VARCHAR(50) NOT NULL DEFAULT 'GHCM' COMMENT 'Mã vùng quản lý kinh doanh (Ví dụ: GHCM, MF1)',
  `special_province` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Tỉnh đặc biệt theo chính sách MOFT (0: Thường, 1: Đặc biệt)',
  `latitude` DECIMAL(10, 7) NOT NULL COMMENT '📍 Vĩ độ GPS chuẩn của điểm bán',
  `longitude` DECIMAL(10, 7) NOT NULL COMMENT '📍 Kinh độ GPS chuẩn của điểm bán',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1: Cửa hàng đang hoạt động, 0: Đóng cửa / Ngừng kinh doanh',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_outlets_account` (`account`),
  KEY `idx_outlets_tier_seg` (`tier`, `segment`),
  KEY `idx_outlets_geo` (`latitude`, `longitude`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh mục cửa hàng MOFT (Nạp động từ Excel)';

-- ==============================================================================
-- 5. BẢNG NHÂN SỰ THỊ TRƯỜNG (merchandisers - Đội ngũ MER)
-- ==============================================================================
CREATE TABLE `merchandisers` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã định danh nhân viên MER (Ví dụ: MER001)',
  `full_name` VARCHAR(100) NOT NULL COMMENT 'Họ và tên nhân viên Merchandiser',
  `phone` VARCHAR(20) NULL COMMENT 'Số điện thoại',
  `area_id` VARCHAR(50) NOT NULL COMMENT 'Khu vực phụ trách',
  `kas_id` INT NOT NULL COMMENT 'Khóa ngoại: KAS (Giám sát chuỗi) phụ trách trực tiếp trỏ sang users(id)',
  `status` ENUM('ACTIVE', 'LEAVE') NOT NULL DEFAULT 'ACTIVE' COMMENT 'Trạng thái nhân sự',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_mer_kas` (`kas_id`),
  CONSTRAINT `fk_mer_kas` FOREIGN KEY (`kas_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh sách nhân viên thị trường MER';

-- ==============================================================================
-- 6. BẢNG DANH MỤC SẢN PHẨM (products - HeiView SKU chuyên biệt MOFT)
-- ==============================================================================
CREATE TABLE `products` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã SKU sản phẩm (Ví dụ: HNK_SILVER_330_CAN, TGR_CRYSTAL_330_CAN)',
  `product_name` VARCHAR(150) NOT NULL COMMENT 'Tên sản phẩm',
  `brand` VARCHAR(50) NOT NULL DEFAULT 'Heineken' COMMENT 'Thương hiệu MOFT: Heineken, Tiger, Bia Viet, Larue',
  `group_code` ENUM('GROUP_1', 'GROUP_2', 'GROUP_3', 'GROUP_4') NOT NULL COMMENT 'Nhóm chiến lược NND',
  `group_name` VARCHAR(100) NOT NULL COMMENT 'Tên nhóm: Cao cấp nhẹ êm, Cao cấp đậm vị, Cao cấp mới, Phổ thông',
  `picos_image_url` VARCHAR(255) NULL COMMENT 'Đường dẫn ảnh mẫu trưng bày chuẩn PICOS của Heineken',
  `default_facing` INT NOT NULL DEFAULT 1 COMMENT 'Số mặt nhìn tối thiểu quy định',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Xóa mềm (Soft-delete): 1: Đang bán, 0: Ngừng kinh doanh',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh mục sản phẩm HeiView dự án MOFT';

-- ==============================================================================
-- 7. BẢNG CHỈ TIÊU KPI THÁNG (kpi_targets - Ghép động theo ma trận MOFT)
-- 👉 ĐÃ TINH GỌN: BỎ SOD, PROMOTION, VISIBILITY. TẬP TRUNG VÀO: NND, PLANOGRAM, FAIR SHARE
-- ==============================================================================
CREATE TABLE `kpi_targets` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `month_year` INT NOT NULL COMMENT 'Tháng áp dụng (Ví dụ: 202608)',
  `outlet_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang outlets',
  `target_nnd_skus` INT NOT NULL DEFAULT 4 COMMENT 'Số SKU bắt buộc có mặt (NND: Heineken Silver, Tiger Crystal...)',
  `target_planogram_facings` INT NOT NULL DEFAULT 45 COMMENT 'Số facing chuẩn Planogram trên kệ',
  `target_fair_share_pct` DECIMAL(5, 2) NOT NULL DEFAULT 60.00 COMMENT 'Tỷ lệ chiếm diện tích kệ bia tối thiểu (%)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kpi_target_month_outlet` (`month_year`, `outlet_id`),
  KEY `fk_kpi_target_outlet` (`outlet_id`),
  CONSTRAINT `fk_kpi_target_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chỉ tiêu KPI tháng cho từng cửa hàng';

-- ==============================================================================
-- 8. BẢNG KẾ HOẠCH VIẾNG THĂM (tovisit_plans - Sinh động từ thuật toán Greedy)
-- ==============================================================================
CREATE TABLE `tovisit_plans` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `month_year` INT NOT NULL COMMENT 'Tháng áp dụng (Ví dụ: 202608)',
  `outlet_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang outlets',
  `kas_id` INT NOT NULL COMMENT 'KAS phụ trách hạn mức (Khóa ngoại sang users)',
  `mer_id` VARCHAR(50) NOT NULL COMMENT 'Nhân viên MER được phân bổ (Khóa ngoại sang merchandisers)',
  `priority` VARCHAR(10) NOT NULL COMMENT 'Độ ưu tiên: P1, P2, P4, P6, P8, P10',
  `tovisit_type` TINYINT(1) NOT NULL COMMENT '1: Chính thức (ToVisit 1), 2: Dự phòng (ToVisit 2)',
  `selection_reason` VARCHAR(255) NULL COMMENT 'Lý do giải thuật chọn (Quota KAS + Phủ MER 100%)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plan_month_outlet` (`month_year`, `outlet_id`),
  KEY `fk_plan_outlet` (`outlet_id`),
  KEY `fk_plan_kas` (`kas_id`),
  KEY `fk_plan_mer` (`mer_id`),
  CONSTRAINT `fk_plan_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_plan_kas` FOREIGN KEY (`kas_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_plan_mer` FOREIGN KEY (`mer_id`) REFERENCES `merchandisers` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Kế hoạch ToVisit sinh tự động từ thuật toán';

-- ==============================================================================
-- 9. BẢNG PHIÊN AUDIT HIỆN TRƯỜNG (audits)
-- 👉 ĐẦY ĐỦ CHECK-IN GPS, GHI ÂM, NHẬN DIỆN KHUÔN MẶT, VÀ KAS COMMENT PHÊ DUYỆT
-- ==============================================================================
CREATE TABLE `audits` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã phiên audit (Ví dụ: AUD_202608_001)',
  `plan_id` INT NULL COMMENT 'Khóa ngoại trỏ sang tovisit_plans',
  `outlet_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang outlets',
  `mer_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại: Nhân viên đi audit',
  `audit_date` DATE NOT NULL COMMENT 'Ngày viếng thăm',
  `checkin_time` DATETIME NOT NULL COMMENT 'Thời điểm bấm nút Check-in GPS',
  `checkout_time` DATETIME NULL COMMENT 'Thời điểm hoàn tất audit',
  `checkin_lat` DECIMAL(10, 7) NOT NULL COMMENT '📍 Vĩ độ GPS thực tế lúc nhân viên đứng bấm máy',
  `checkin_lng` DECIMAL(10, 7) NOT NULL COMMENT '📍 Kinh độ GPS thực tế lúc nhân viên đứng bấm máy',
  `distance_meters` FLOAT NOT NULL COMMENT 'Khoảng cách lệch so với GPS chuẩn của cửa hàng (<= 200m)',
  `face_match_score` FLOAT NULL COMMENT 'Điểm nhận diện khuôn mặt nhân viên check-in (vd: 72 điểm)',
  `survey_status` ENUM('SUCCESS', 'REFUSED', 'REPAIRING', 'CLOSED_TEMPORARY', 'CLOSED_PERMANENT', 'NOT_FOUND') NOT NULL DEFAULT 'SUCCESS' COMMENT 'Tình trạng khảo sát: 0.Thành công, 1.Từ chối, 2.Sửa chữa...',
  `audio_record_url` VARCHAR(255) NULL COMMENT 'File ghi âm đối thoại của MER tại điểm bán',
  `status` ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'FAILED_VISIT') NOT NULL DEFAULT 'SUBMITTED' COMMENT 'Trạng thái kiểm duyệt hệ thống',
  `rejection_reason` VARCHAR(255) NULL COMMENT 'Lý do KAS trả lại kết quả audit (nếu REJECTED)',
  `revisit_required` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1: Yêu cầu MER ghé thăm lại, 0: Không',
  `kas_review_status` ENUM('PENDING', 'APPROVE', 'REJECT', 'WAITING_INFO') NOT NULL DEFAULT 'PENDING' COMMENT 'Đánh giá ghi nhận của KAS/QC',
  `kas_note` TEXT NULL COMMENT 'Ghi chú / giải trình phản hồi của KAS (KAS Comment)',
  `kas_evidence_url` VARCHAR(255) NULL COMMENT 'Ảnh đối chứng bổ sung do KAS tải lên',
  `verified_by` INT NULL COMMENT 'KAS thực hiện phê duyệt (Khóa ngoại sang users)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_audits_outlet` (`outlet_id`),
  KEY `fk_audits_mer` (`mer_id`),
  KEY `fk_audits_plan` (`plan_id`),
  KEY `fk_audits_verifier` (`verified_by`),
  CONSTRAINT `fk_audits_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_audits_mer` FOREIGN KEY (`mer_id`) REFERENCES `merchandisers` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_audits_plan` FOREIGN KEY (`plan_id`) REFERENCES `tovisit_plans` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_audits_verifier` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phiên audit thực tế tại điểm bán';

-- ==============================================================================
-- 10. BẢNG HÌNH ẢNH CHỤP HIỆN TRƯỜNG (audit_photos)
-- 👉 ĐẦY ĐỦ ẢNH SELFIE, TÁC PHONG, MẶT TIỀN, BÊN TRONG, KỆ HÀNG, TỦ MÁT
-- ==============================================================================
CREATE TABLE `audit_photos` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã định danh ảnh',
  `audit_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang audits',
  `photo_url` VARCHAR(255) NOT NULL COMMENT 'Đường dẫn lưu file ảnh trên hệ thống',
  `photo_category` ENUM('SELFIE', 'UNIFORM', 'FACADE', 'INSIDE', 'SHELF', 'COOLER', 'POSM', 'EVIDENCE_FAIL') NOT NULL COMMENT 'Phân loại: Selfie, Tác phong, Mặt tiền, Bên trong, Kệ hàng, Tủ mát, Minh chứng lỗi',
  `captured_at` DATETIME NOT NULL COMMENT 'Thời điểm chụp ảnh',
  `ai_processed` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1: Đã chạy qua mô hình AI, 0: Chưa chạy',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_photos_audit` (`audit_id`),
  CONSTRAINT `fk_photos_audit` FOREIGN KEY (`audit_id`) REFERENCES `audits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Hình ảnh chụp selfie, tác phong, kệ hàng, tủ mát';

-- ==============================================================================
-- 11. BẢNG KẾT QUẢ AI NHẬN DIỆN SẢN PHẨM TRÊN ẢNH (ai_detected_items)
-- 👉 LƯU BÓC TÁCH TỪNG LON BIA CỦA AI: SKU, BOUNDING BOX, SỐ FACING, CẢNH BÁO OOS
-- ==============================================================================
CREATE TABLE `ai_detected_items` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `photo_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang audit_photos',
  `product_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang products (Xác định SKU nào)',
  `confidence_score` FLOAT NOT NULL COMMENT '🤖 Độ tin cậy nhận diện của AI (0.00 đến 1.00)',
  `bounding_box` JSON NOT NULL COMMENT '🤖 Tọa độ khung chữ nhật bao quanh lon bia: {"x": 120, "y": 80, "w": 45, "h": 110}',
  `detected_facing` INT NOT NULL DEFAULT 1 COMMENT '🤖 Số mặt nhìn AI đếm được cho SKU này',
  `is_oos_alert` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1: Cảnh báo khoảng trống đứt hàng (Out-Of-Stock)',
  `detected_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_ai_photo` (`photo_id`),
  KEY `fk_ai_product` (`product_id`),
  CONSTRAINT `fk_ai_photo` FOREIGN KEY (`photo_id`) REFERENCES `audit_photos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ai_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Kết quả AI nhận diện sản phẩm và đếm facing';

-- ==============================================================================
-- 12. BẢNG KẾT QUẢ ĐÁNH GIÁ CHỈ SỐ KPI (audit_results)
-- 👉 ĐÃ TINH GỌN: CHỈ CÒN ATTENDANCE, NND, PLANOGRAM, FAIR_SHARE (BỎ SOD & PROMOTION)
-- ==============================================================================
CREATE TABLE `audit_results` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `audit_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang audits',
  `kpi_type` ENUM('ATTENDANCE', 'NND', 'PLANOGRAM', 'FAIR_SHARE') NOT NULL COMMENT 'Loại KPI: Chấm công GPS, Must-Have SKU, Facing Planogram, % Thị phần kệ',
  `target_value` DECIMAL(10, 2) NOT NULL COMMENT 'Chỉ tiêu cần đạt',
  `actual_value` DECIMAL(10, 2) NOT NULL COMMENT 'Số liệu thực tế ghi nhận',
  `is_passed` TINYINT(1) NOT NULL COMMENT '1: ĐẠT, 0: RỚT KPI',
  `explanation` TEXT NULL COMMENT 'Giải trình chi tiết lý do đạt/rớt phục vụ khiếu nại Dispute',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_results_audit` (`audit_id`),
  CONSTRAINT `fk_results_audit` FOREIGN KEY (`audit_id`) REFERENCES `audits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chi tiết điểm đánh giá KPI từng cửa hàng';

-- ==============================================================================
-- 13. BẢNG GIÁM SÁT TỦ MÁT HEINEKEN (coolers)
-- ==============================================================================
CREATE TABLE `coolers` (
  `id` VARCHAR(50) NOT NULL COMMENT 'Mã tủ mát (Ví dụ: CLR_COOP_01)',
  `outlet_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang outlets',
  `cooler_type` VARCHAR(50) NOT NULL DEFAULT '2-Door Glass Cooler' COMMENT 'Loại tủ mát Heineken',
  `temperature_c` FLOAT NULL COMMENT 'Nhiệt độ đo được (°C)',
  `decal_status` ENUM('GOOD', 'PEELED', 'DAMAGED') NOT NULL DEFAULT 'GOOD' COMMENT 'Tình trạng dán nhãn decal thương hiệu',
  `purity_compliance` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1: 100% chứa sản phẩm của hãng, 0: Bị lẫn hàng khác',
  `last_inspected_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `fk_coolers_outlet` (`outlet_id`),
  CONSTRAINT `fk_coolers_outlet` FOREIGN KEY (`outlet_id`) REFERENCES `outlets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Giám sát tủ mát Heineken tại điểm bán';

-- ==============================================================================
-- 14. BẢNG XỬ LÝ KHIẾU NẠI SỐ LIỆU (disputes)
-- Khóa ngoại:
--   - created_by: Trỏ sang users(id) (Người khiếu nại: KAS / Client)
--   - resolved_by: Trỏ sang admins(id) (Quản trị viên xử lý phán quyết)
-- ==============================================================================
CREATE TABLE `disputes` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `audit_id` VARCHAR(50) NOT NULL COMMENT 'Khóa ngoại trỏ sang audits',
  `created_by` INT NOT NULL COMMENT 'Khóa ngoại trỏ sang users (Người mở khiếu nại: KAS/Client)',
  `reason` TEXT NOT NULL COMMENT 'Nội dung giải trình khiếu nại',
  `evidence_photo_url` VARCHAR(255) NULL COMMENT 'Ảnh minh chứng bổ sung',
  `status` ENUM('PENDING', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'PENDING' COMMENT 'Trạng thái khiếu nại',
  `resolved_by` INT NULL COMMENT 'Khóa ngoại trỏ sang admins (Quản trị viên / Ops Manager xử lý)',
  `resolution_note` TEXT NULL COMMENT 'Ghi chú kết luận giải quyết',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `fk_disputes_audit` (`audit_id`),
  KEY `fk_disputes_creator` (`created_by`),
  KEY `fk_disputes_resolver` (`resolved_by`),
  CONSTRAINT `fk_disputes_audit` FOREIGN KEY (`audit_id`) REFERENCES `audits` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_disputes_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_disputes_resolver` FOREIGN KEY (`resolved_by`) REFERENCES `admins` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Quy trình xử lý khiếu nại số liệu KPI';

-- ==============================================================================
-- 15. BẢNG KHÓA KỲ NGHIỆM THU DỮ LIỆU (period_locks)
-- Khóa ngoại:
--   - locked_by: Trỏ sang admins(id) (Chỉ Super Admin / Ops Manager mới có quyền chốt kỳ)
-- ==============================================================================
CREATE TABLE `period_locks` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `month_year` INT NOT NULL COMMENT 'Kỳ tháng năm được khóa (Ví dụ: 202608)',
  `locked_by` INT NOT NULL COMMENT 'Khóa ngoại trỏ sang admins (Ops Manager / Super Admin)',
  `locked_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Dấu thời gian khóa vĩnh viễn (Timestamped Lock)',
  `total_executed_outlets` INT NOT NULL COMMENT 'Tổng số cửa hàng Approved được chốt KPI',
  `is_synced_sql_server` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1: Đã đồng bộ sang SQL Server doanh nghiệp',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_period_lock_month` (`month_year`),
  KEY `fk_locks_admin` (`locked_by`),
  CONSTRAINT `fk_locks_admin` FOREIGN KEY (`locked_by`) REFERENCES `admins` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Đóng băng dữ liệu nghiệm thu tháng';

-- ==============================================================================
-- DỮ LIỆU CẤU HÌNH HỆ THỐNG BAN ĐẦU (SEED DATA TỐI THIỂU)
-- Ghi chú: Không chứa bất kỳ dữ liệu cửa hàng nào, toàn bộ dữ liệu nghiệp vụ
--          sẽ được nạp động từ file Excel người dùng tải lên.
-- ==============================================================================

-- 1. Nạp tài khoản Quản trị viên (admins) mặc định ban đầu (Mật khẩu: 123456)
INSERT INTO `admins` (`id`, `username`, `email`, `password_hash`, `full_name`, `phone`, `admin_level`, `is_active`) VALUES
(1, 'admin', 'admin@smollan.com.vn', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'Nguyễn Quản Trị (Ops Manager)', '0901234567', 'SUPER_ADMIN', 1);

-- 2. Nạp danh mục 3 vai trò tác nghiệp hiện trường & đối tác MOFT (roles)
INSERT INTO `roles` (`id`, `role_name`, `description`) VALUES
('KAS', 'Giám sát bán hàng (KAS)', 'Duyệt kết quả audit, kích hoạt cửa hàng thay thế, phản hồi khiếu nại FS'),
('AUDITOR', 'Nhân viên thị trường (MER)', 'Check-in GPS, kiểm tra facing, chụp ảnh hiện trường, ghi âm'),
('CLIENT', 'Đại diện Khách hàng (MOFT - Heineken)', 'Tra cứu danh mục HeiView, theo dõi dashboard và gửi phản hồi/khiếu nại');

-- 3. Nạp mẫu tài khoản tác nghiệp thực tế từ dữ liệu Smollan (users)
-- Quy ước mật khẩu:
--   - KAS: Username là KAS_ID, Mật khẩu là KAS_ID (ví dụ: 80706938)
--   - MER: Username là MER_ID, Mật khẩu là MER_ID (ví dụ: 70900008)
--   - CLIENT: Username là client1, client2..., Mật khẩu là 1111111
INSERT INTO `users` (`id`, `username`, `password_hash`, `full_name`, `email`, `phone`, `role_id`, `status`) VALUES
(1, '80706938', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'NGUYỄN THỊ HỒNG DUNG (KAS MF1)', 'kas.dung@smollan.com.vn', '0902345678', 'KAS', 'ACTIVE'),
(2, '80706761', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'PHẠM THỊ HỒNG NGỌC (KAS MF3)', 'kas.ngoc@smollan.com.vn', '0902345679', 'KAS', 'ACTIVE'),
(3, '70900008', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'Nguyễn Mạc Khánh Bank (MER)', 'mer.bank@smollan.com.vn', '0903456789', 'AUDITOR', 'ACTIVE'),
(4, '70900009', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'Đỗ Nguyên Bảo (MER)', 'mer.bao@smollan.com.vn', '0903456790', 'AUDITOR', 'ACTIVE'),
(5, 'client1', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'Đại diện MOFT Heineken 1', 'client1@heineken.com', '0904567890', 'CLIENT', 'ACTIVE'),
(6, 'client2', '$2a$12$N9qo8uLOickgx2ZMRZoMye.I.kM0Mh12k3.3e84rZ11Lh.L9m4Qum', 'Đại diện MOFT Heineken 2', 'client2@heineken.com', '0904567891', 'CLIENT', 'ACTIVE');

-- 4. Nạp mẫu danh sách nhân sự thị trường MER (merchandisers) liên kết với KAS
INSERT INTO `merchandisers` (`id`, `full_name`, `phone`, `area_id`, `kas_id`, `status`) VALUES
('70900008', 'Nguyễn Mạc Khánh Bank', '0903456789', 'MF1', 1, 'ACTIVE'),
('70900009', 'Đỗ Nguyên Bảo', '0903456790', 'MF1', 1, 'ACTIVE');

-- 4. Nạp danh mục các dòng bia chủ lực của nhãn hàng Heineken MOFT (HeiView Catalog)
INSERT INTO `products` (`id`, `product_name`, `brand`, `group_code`, `group_name`, `default_facing`, `is_active`) VALUES
('HNK_SILVER_330_CAN', 'Heineken Silver 330ml Lon', 'Heineken', 'GROUP_1', 'Cao cấp nhẹ êm', 12, 1),
('HNK_ORIGINAL_330_CAN', 'Heineken Original 330ml Lon', 'Heineken', 'GROUP_2', 'Cao cấp đậm vị', 18, 1),
('TGR_CRYSTAL_330_CAN', 'Tiger Crystal 330ml Lon', 'Tiger', 'GROUP_1', 'Cao cấp nhẹ êm', 14, 1),
('TGR_REGULAR_330_CAN', 'Tiger Regular 330ml Lon', 'Tiger', 'GROUP_2', 'Cao cấp đậm vị', 16, 1),
('BVT_330_CAN', 'Bia Việt 330ml Lon', 'Bia Viet', 'GROUP_4', 'Phổ thông dễ uống', 8, 1),
('LAR_SMOOTH_330_CAN', 'Larue Smooth 330ml Lon', 'Larue', 'GROUP_4', 'Phổ thông dễ uống', 6, 1);


-- ==============================================================================
-- 16. BẢNG PHỤ TRỢ HỆ THỐNG LARAVEL (personal_access_tokens & sessions)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS `personal_access_tokens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tokenable_type` VARCHAR(255) NOT NULL,
  `tokenable_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `token` VARCHAR(64) NOT NULL,
  `abilities` TEXT NULL,
  `last_used_at` TIMESTAMP NULL,
  `expires_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`, `tokenable_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `id` VARCHAR(255) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `payload` LONGTEXT NOT NULL,
  `last_activity` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
