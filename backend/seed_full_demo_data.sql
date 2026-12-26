-- ==============================================================================
-- DỮ LIỆU MẪU ĐẦY ĐỦ CHO TẤT CẢ CÁC BẢNG (SEED DEMO DATA)
-- Hệ thống Quản lý Vận hành Merchandising & Theo dõi KPI - Smollan MOFT Heineken
-- ==============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. NẠP DANH MỤC CỬA HÀNG MẪU (outlets - Khớp 100% các màn hình Admin & HeiView)
INSERT INTO `outlets` (`id`, `name`, `account`, `tier`, `segment`, `address`, `ward`, `district`, `province`, `area_id`, `special_province`, `latitude`, `longitude`, `is_active`) VALUES
('65540224', 'TH QUÝ', 'COOPMART', 'PLATINUM', 'HYPER', 'Hap, 48, Phường Thới An', 'Thới An', 'Quận 12', 'Thành phố Hồ Chí Minh', 'MF1', 0, 10.8524000, 106.6642000, 1),
('65509765', 'Tạp Hóa Bội Bội', 'WINMART', 'GOLD', 'SUPER', '124 Nguyễn Đình Chiểu', 'Phường 6', 'Quận 3', 'Thành phố Hồ Chí Minh', 'MF1', 0, 10.7768000, 106.7008000, 1),
('64397162', 'Th Ân Xí (DSM)', 'GO', 'SILVER', 'SUPER', '45 Lê Duẩn', 'Hải Châu 1', 'Hải Châu', 'Thành phố Đà Nẵng', 'MF2', 1, 16.0544000, 108.2022000, 1),
('65004782', 'HẠNH', 'COOPMART', 'BRONZE', 'CVS', 'Khu phố 3, Tân Biên', 'Tân Biên', 'Biên Hòa', 'Tỉnh Đồng Nai', 'MF1', 0, 10.9574000, 106.8427000, 1),
('63230571', 'SHOP KHÁNH LINH', 'CIRCLE_K', 'GOLD', 'CVS', '88 Phố Huế', 'Hàng Bài', 'Hoàn Kiếm', 'Thành phố Hà Nội', 'MF3', 0, 21.0285000, 105.8542000, 1),
('65001378', 'CAM QUYEN', 'TOPS_MARKET', 'PLATINUM', 'SUPER', '201 Lý Thường Kiệt', 'Phường 7', 'Quận 11', 'Thành phố Hồ Chí Minh', 'MF1', 0, 10.7626220, 106.6601720, 1),
('65064468', 'Chị Vy', 'COOPMART', 'SILVER', 'CVS', '15 Trần Hưng Đạo', 'Phường 2', 'Quận 5', 'Thành phố Hồ Chí Minh', 'MF1', 0, 10.7500000, 106.6700000, 1);

-- 2. NẠP CHỈ TIÊU KPI THÁNG CHO TỪNG CỬA HÀNG (kpi_targets)
INSERT INTO `kpi_targets` (`id`, `month_year`, `outlet_id`, `target_nnd_skus`, `target_planogram_facings`, `target_fair_share_pct`) VALUES
(1, 202611, '65540224', 4, 45, 60.00),
(2, 202611, '65509765', 4, 40, 55.00),
(3, 202611, '64397162', 3, 35, 50.00),
(4, 202611, '65004782', 3, 25, 45.00),
(5, 202611, '63230571', 4, 30, 50.00),
(6, 202611, '65001378', 4, 50, 60.00),
(7, 202611, '65064468', 3, 25, 45.00);

-- 3. NẠP KẾ HOẠCH VIẾNG THĂM (tovisit_plans - Thuật toán Greedy ToVisit)
INSERT INTO `tovisit_plans` (`id`, `month_year`, `outlet_id`, `kas_id`, `mer_id`, `priority`, `tovisit_type`, `selection_reason`) VALUES
(1, 202611, '65540224', 1, '70900008', 'P1', 1, 'Ưu tiên viếng thăm P1 (Platinum Hyper) - Quota KAS Nguyễn Thị Hồng Dung'),
(2, 202611, '65509765', 1, '70900008', 'P2', 1, 'Cửa hàng Gold Super - Phân bổ cho MER Nguyễn Mạc Khánh Bank'),
(3, 202611, '64397162', 2, '70900009', 'P4', 1, 'Cửa hàng Silver Super - Phân bổ cho MER Đỗ Nguyên Bảo'),
(4, 202611, '65004782', 1, '70900008', 'P6', 1, 'Điểm bán Bronze CVS - Khu vực Đông Nam Bộ'),
(5, 202611, '63230571', 2, '70900009', 'P2', 1, 'Chuỗi Circle K - Quota KAS Phạm Thị Hồng Ngọc'),
(6, 202611, '65001378', 1, '70900008', 'P1', 1, 'Tops Market An Phú - Cửa hàng trọng điểm Platinum'),
(7, 202611, '65064468', 1, '70900008', 'P4', 2, 'Cửa hàng dự phòng ToVisit 2 (Thay thế khi điểm chính gặp sự cố)');

-- 4. NẠP PHIÊN KHẢO SÁT HIỆN TRƯỜNG THỰC TẾ (audits - Khớp đúng ảnh giao diện)
INSERT INTO `audits` (`id`, `plan_id`, `outlet_id`, `mer_id`, `audit_date`, `checkin_time`, `checkout_time`, `checkin_lat`, `checkin_lng`, `distance_meters`, `face_match_score`, `survey_status`, `audio_record_url`, `status`, `rejection_reason`, `revisit_required`, `kas_review_status`, `kas_note`, `kas_evidence_url`, `verified_by`) VALUES
('AUD_202611_001', 1, '65540224', '70900008', '2026-11-05', '2026-11-05 11:38:00', '2026-11-05 12:15:00', 11.0593233, 106.4436538, 18.0, 72.0, 'SUCCESS', 'https://storage.googleapis.com/smollan-moft/audio/audit_65540224.mp3', 'APPROVED', NULL, 0, 'APPROVE', 'KAS Nguyễn Thị Hồng Dung (MF1) xác nhận duyệt chỉ tiêu Planogram 63/45 facings đạt 140%. Trưng bày chuẩn PICOS.', 'https://storage.googleapis.com/smollan-moft/evidence/kas_proof_001.jpg', 1),
('AUD_202611_002', 2, '65509765', '70900008', '2026-11-05', '2026-11-05 11:33:00', '2026-11-05 11:58:00', 10.7768500, 106.7008200, 25.4, 85.0, 'SUCCESS', 'https://storage.googleapis.com/smollan-moft/audio/audit_65509765.mp3', 'SUBMITTED', NULL, 0, 'PENDING', 'Đang chờ KAS kiểm duyệt số lượng facing', NULL, NULL);

-- 5. NẠP THƯ VIỆN HÌNH ẢNH HIỆN TRƯỜNG (audit_photos)
INSERT INTO `audit_photos` (`id`, `audit_id`, `photo_url`, `photo_category`, `captured_at`, `ai_processed`) VALUES
('IMG_001', 'AUD_202611_001', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80', 'SELFIE', '2026-11-05 11:38:30', 1),
('IMG_002', 'AUD_202611_001', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=80', 'UNIFORM', '2026-11-05 11:39:15', 1),
('IMG_003', 'AUD_202611_001', 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80', 'FACADE', '2026-11-05 11:40:00', 0),
('IMG_004', 'AUD_202611_001', 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=400&q=80', 'INSIDE', '2026-11-05 11:41:20', 0),
('IMG_005', 'AUD_202611_001', 'https://images.unsplash.com/photo-1608270546103-975001bf0214?w=400&q=80', 'SHELF', '2026-11-05 11:43:00', 1),
('IMG_006', 'AUD_202611_001', 'https://images.unsplash.com/photo-1584282479904-45e05dcf9a76?w=400&q=80', 'COOLER', '2026-11-05 11:45:00', 0);

-- 6. NẠP KẾT QUẢ AI BÓC TÁCH LON BIA (ai_detected_items)
INSERT INTO `ai_detected_items` (`id`, `photo_id`, `product_id`, `confidence_score`, `bounding_box`, `detected_facing`, `is_oos_alert`) VALUES
(1, 'IMG_005', 'HNK_ORIGINAL_330_CAN', 0.96, '{"x": 120, "y": 80, "w": 45, "h": 110}', 18, 0),
(2, 'IMG_005', 'HNK_SILVER_330_CAN', 0.94, '{"x": 170, "y": 80, "w": 45, "h": 110}', 8, 0),
(3, 'IMG_005', 'TGR_CRYSTAL_330_CAN', 0.98, '{"x": 220, "y": 80, "w": 45, "h": 110}', 9, 0),
(4, 'IMG_005', 'TGR_REGULAR_330_CAN', 0.92, '{"x": 270, "y": 80, "w": 45, "h": 110}', 4, 0),
(5, 'IMG_005', 'LAR_SMOOTH_330_CAN', 0.89, '{"x": 320, "y": 80, "w": 45, "h": 110}', 2, 0);

-- 7. NẠP KẾT QUẢ ĐÁNH GIÁ 4 CHỈ SỐ KPI (audit_results - 140% Planogram)
INSERT INTO `audit_results` (`id`, `audit_id`, `kpi_type`, `target_value`, `actual_value`, `is_passed`, `explanation`) VALUES
(1, 'AUD_202611_001', 'ATTENDANCE', 200.00, 18.00, 1, 'Chấm công GPS hợp lệ: Sai số 18m <= 200m quy định. Selfie khuôn mặt đạt 72 điểm.'),
(2, 'AUD_202611_001', 'NND', 4.00, 4.00, 1, 'Đủ độ phủ 4/4 SKU bia bắt buộc (Heineken Silver, Original, Tiger Crystal, Regular).'),
(3, 'AUD_202611_001', 'PLANOGRAM', 45.00, 63.00, 1, 'Thực tế đếm được 63 facing / Target 45 facing (Đạt tỷ lệ 140%).'),
(4, 'AUD_202611_001', 'FAIR_SHARE', 60.00, 65.50, 1, 'Tỷ lệ chiếm diện tích kệ bia Heineken đạt 65.5% >= 60% chỉ tiêu.');

-- 8. NẠP GIÁM SÁT TỦ MÁT HEINEKEN (coolers)
INSERT INTO `coolers` (`id`, `outlet_id`, `cooler_type`, `temperature_c`, `decal_status`, `purity_compliance`, `last_inspected_at`) VALUES
('CLR_65540224_01', '65540224', '2-Door Glass Cooler', 4.2, 'GOOD', 1, '2026-11-05 11:45:00'),
('CLR_65509765_01', '65509765', '1-Door Heineken Silver Cooler', 3.8, 'GOOD', 1, '2026-11-05 11:35:00');

-- 9. NẠP KHIẾU NẠI SỐ LIỆU MẪU (disputes)
INSERT INTO `disputes` (`id`, `audit_id`, `created_by`, `reason`, `evidence_photo_url`, `status`, `resolved_by`, `resolution_note`, `created_at`, `resolved_at`) VALUES
(1, 'AUD_202611_001', 1, 'KAS khiếu nại ghi nhận thêm 2 facing Tiger Coolpack do xếp phía sau cột trụ', 'https://storage.googleapis.com/smollan-moft/evidence/dispute_001.jpg', 'ACCEPTED', 1, 'Ops Manager chấp thuận: Cập nhật chỉ tiêu từ 61 lên 63 facing (140%).', '2026-11-05 14:00:00', '2026-11-05 15:30:00');

-- 10. NẠP KHÓA KỲ NGHIỆM THU THÁNG TRƯỚC (period_locks)
INSERT INTO `period_locks` (`id`, `month_year`, `locked_by`, `locked_at`, `total_executed_outlets`, `is_synced_sql_server`) VALUES
(1, 202610, 1, '2026-10-31 23:59:59', 185, 1);

SET FOREIGN_KEY_CHECKS = 1;
