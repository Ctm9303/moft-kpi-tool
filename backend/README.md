# HỆ THỐNG BACKEND RESTFUL API - SMOLLAN VIETNAM (HEINEKEN MOFT)

Hệ thống Quản lý Vận hành Merchandising & Theo dõi KPI Điểm bán lẻ (HeiView & AI).

---

## 1. CÔNG NGHỆ ÁP DỤNG
- **Framework**: Laravel 11.x (PHP 8.2+).
- **Cơ sở dữ liệu**: MySQL 8.x / MariaDB (WampServer).
- **Xác thực**: Laravel Sanctum với cấu hình Multi-Auth Guards độc lập (`admin` và `user`).
- **Xử lý Excel**: `maatwebsite/excel` (Import/Export danh sách điểm bán & kế hoạch ToVisit).
- **Kiến trúc**: Clean Architecture / Service Layer Pattern (Tách Controller mỏng và Service dày).

---

## 2. HƯỚNG DẪN CÀI ĐẶT & CHẠY DỰ ÁN VỚI WAMPSERVER

### Bước 1: Khởi tạo Cơ sở dữ liệu trên phpMyAdmin
1. Bật **WampServer** (đảm bảo biểu tượng Wamp màu xanh lá cây).
2. Mở trình duyệt vào phpMyAdmin: `http://localhost/phpmyadmin`.
3. Nhấp vào tab **Import** và chọn file:
   `C:\Users\ctmde\OneDrive\Desktop\Duan\backend\smollan_database_schema.sql`
4. Bấm **Import**. Hệ thống sẽ tự động tạo CSDL `smollan_moft_merchandising_db` với đầy đủ 15 bảng và dữ liệu mẫu thực tế.

### Bước 2: Cài đặt Dependencies (nếu chạy lần đầu)
Mở PowerShell hoặc Command Prompt tại thư mục `backend`:
```bash
cd C:\Users\ctmde\OneDrive\Desktop\Duan\backend
composer install
php artisan key:generate
php artisan storage:link
```

### Bước 3: Khởi chạy Backend Server
```bash
php artisan serve
```
Backend API sẽ hoạt động tại địa chỉ: `http://127.0.0.1:8000`

---

## 3. DANH SÁCH TÀI KHOẢN MẪU ĐỂ TEST API

| Nhóm | Tên đăng nhập (`username`) | Mật khẩu | Quyền hạn / Ghi chú |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `123456` | Quản trị viên (Super Admin / Ops Manager) |
| **KAS** | `80706938` | `80706938` | Giám sát KAS (Nguyễn Thị Hồng Dung - MF1) |
| **KAS** | `80706761` | `80706761` | Giám sát KAS (Phạm Thị Hồng Ngọc - MF3) |
| **MER** | `70900008` | `70900008` | Nhân viên thị trường (Nguyễn Mạc Khánh Bank) |
| **MER** | `70900009` | `70900009` | Nhân viên thị trường (Đỗ Nguyên Bảo) |
| **Client** | `client1` | `1111111` | Đại diện Khách hàng Heineken Vietnam |

---

## 4. TỔNG QUAN DANH SÁCH API ENDPOINTS CHÍNH

### Nhóm 1: Xác thực (Auth)
- `POST /api/v1/auth/admin/login`: Đăng nhập Admin.
- `POST /api/v1/auth/user/login`: Đăng nhập KAS, MER, Client.
- `GET  /api/v1/auth/admin/me`: Thông tin Admin hiện tại.
- `GET  /api/v1/auth/user/me`: Thông tin User hiện tại.
- `POST /api/v1/auth/admin/logout` & `POST /api/v1/auth/user/logout`.

### Nhóm 2: Quản trị Admin (Guard: admin)
- `POST /api/v1/admin/outlets/import-excel`: Nạp file Excel Master Outlets.
- `GET  /api/v1/admin/outlets`: Danh sách cửa hàng (kèm bộ lọc & phân trang).
- `POST /api/v1/admin/tovisit/generate`: Chạy thuật toán Greedy sinh ToVisit.
- `GET  /api/v1/admin/tovisit/plans`: Danh sách phân bổ ToVisit (P1..P10).
- `PUT  /api/v1/admin/tovisit/replace-outlet`: Kích hoạt cửa hàng dự phòng ToVisit 2.
- `POST /api/v1/admin/period-locks`: Đóng băng chốt kỳ nghiệm thu tháng.
- `PUT  /api/v1/admin/disputes/{id}/resolve`: Phán quyết khiếu nại số liệu.

### Nhóm 3: Khảo sát Hiện trường (Role: AUDITOR)
- `POST /api/v1/survey/checkin`: Check-in GPS hiện trường ($\le 200m$).
- `POST /api/v1/survey/upload-photo`: Tải lên ảnh Selfie, Tác phong, Mặt tiền, Kệ hàng.
- `POST /api/v1/survey/upload-audio`: Tải lên file ghi âm đối thoại hiện trường (`.mp3`).
- `POST /api/v1/survey/submit`: Nộp phiếu khảo sát & tự động tính điểm 4 KPI.

### Nhóm 4: Báo cáo HeiView & Phản hồi KAS (Role: KAS, CLIENT)
- `GET  /api/v1/heiview/dashboard`: Số liệu tổng quan tiến độ viếng thăm.
- `GET  /api/v1/heiview/stores`: Danh sách điểm bán trên giao diện HeiView.
- `GET  /api/v1/heiview/reports/{auditId}`: Chi tiết Planogram Facing (Actual 63, Target 45, Result 140%).
- `POST /api/v1/heiview/review/{auditId}`: KAS gửi form phản hồi FS (Đồng ý/Từ chối, Ghi chú, Ảnh đối chứng).
- `POST /api/v1/disputes`: Mở khiếu nại số liệu gửi Admin.
