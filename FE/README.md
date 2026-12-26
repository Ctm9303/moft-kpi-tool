# SMOLLAN VIETNAM - HEINEKEN MOFT FRONTEND APPLICATION
> Cổng điều hành Merchandising & Báo cáo Realtime HeiView (Đồ án tốt nghiệp STU)

Hệ thống Web Application cao cấp chuẩn Enterprise, thiết kế theo phong cách Linear/Stripe/Apple, hỗ trợ 100% Tiếng Việt, Clean Architecture và kết nối trực tiếp với Laravel 11 Backend API.

---

## 1. Cấu trúc Thư mục chuẩn mực (Strict Modular Architecture)

```
C:\Users\ctmde\OneDrive\Desktop\Duan\FE/
├── src/
│   ├── app/
│   │   ├── (admin)/admin/              # HỆ THỐNG SMOLLAN ADMIN PORTAL (Ops Manager)
│   │   │   ├── login/                  # Đăng nhập EOE Navy Gradient
│   │   │   ├── dashboard/              # Tổng quan KPI 195 cửa hàng
│   │   │   ├── tasks/hvn-eoe/          # Quản lý tác vụ khảo sát HVN EOE
│   │   │   │   └── [id]/               # Chi tiết 2 cột (Audio, Selfie AI, PICOS)
│   │   │   ├── outlets/                # Danh mục Cửa hàng (Import Excel)
│   │   │   ├── tovisit/                # Kế hoạch ToVisit (Thuật toán Greedy)
│   │   │   ├── period-locks/           # Đóng băng khóa kỳ thanh toán
│   │   │   └── settings/questions/     # Cấu hình bộ câu hỏi khảo sát
│   │   ├── (heiview)/heiview/          # HỆ THỐNG HEIVIEW PORTAL (KAS & Heineken)
│   │   │   ├── login/                  # Đăng nhập Heineken Green & Red Star
│   │   │   ├── dashboard/              # Báo cáo Realtime HeiView Report
│   │   │   ├── planogram/              # Chi tiết Planogram (Actual 63 / Target 45 = 140%)
│   │   │   └── review/[auditId]/       # Khối phản hồi KAS & Contact Center
│   │   ├── layout.tsx                  # Root Layout & ToastProvider
│   │   ├── page.tsx                    # Portal Switcher / Landing Hub
│   │   └── globals.css                 # Theme Tokens & Typography
│   ├── components/
│   │   ├── ui/                         # Atomic Primitives: Button, Input, Modal, Badge, Card, Skeleton, Toast
│   │   ├── layout/                     # AdminSidebar, AdminHeader, HeiviewHeader
│   │   └── shared/                     # PageHeader, DataTable, ConfirmDialog, StatusBadge
│   ├── lib/
│   │   ├── api.ts                      # Kết nối Laravel API + Mock Fallback
│   │   └── utils.ts                    # Format tiền tệ VND, ngày giờ DD/MM/YYYY
│   └── types/                          # TypeScript Strict Models
└── package.json
```

---

## 2. Hướng dẫn Chạy Ứng dụng

### Khởi động Frontend:
```bash
cd C:\Users\ctmde\OneDrive\Desktop\Duan\FE
npm run dev
```
Truy cập: `http://localhost:3000`

### Khởi động song song Backend Laravel:
```bash
cd C:\Users\ctmde\OneDrive\Desktop\Duan\backend
php artisan serve
```
Backend chạy tại: `http://127.0.0.1:8000`

---

## 3. Tài khoản Đăng nhập Hệ thống:

1. **Smollan Admin Portal** (`/admin/login`):
   - Mã dự án: `EOE`
   - Tài khoản: `admin`
   - Mật khẩu: `123456`

2. **Heineken HeiView Portal** (`/heiview/login`):
   - Tài khoản KAS: `80706938` (KAS Nguyễn Thị Hồng Dung)
   - Mật khẩu: `123456`
