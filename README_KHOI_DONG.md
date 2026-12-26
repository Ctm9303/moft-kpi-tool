# HƯỚNG DẪN KHỞI ĐỘNG HỆ THỐNG MOFT SMOLLAN - HEINEKEN

## Cách 1: Khởi động nhanh bằng 1-Click (Khuyên dùng)
Chỉ cần nhấp đúp chuột vào file:
👉 **`start_project.bat`** (nằm ngay trong thư mục `Duan`).
File này sẽ tự động:
1. Kiểm tra và mở MySQL nếu chưa bật.
2. Khởi động Backend Laravel trên cổng `8000` (sử dụng PHP 8.2).
3. Khởi động Frontend Next.js trên cổng `3000`.
4. Tự động mở trình duyệt tại `http://localhost:3000/login`.

---

## Cách 2: Khởi động trực tiếp bên trong VS Code
Mở thư mục `Duan` bằng VS Code:

### Bước 1: Mở MySQL
- Bật WampServer (biểu tượng W màu xanh lá ở góc phải màn hình).

### Bước 2: Mở Terminal Backend (Cửa sổ 1)
Nhấn tổ hợp phím `Ctrl + ` ` (mở Terminal), chạy lệnh:
```powershell
cd backend
$env:PATH = "C:\wamp64\bin\php\php8.2.29;" + $env:PATH
php artisan serve --port=8000
```
> *Lưu ý: Bắt buộc cần dòng `$env:PATH` để VS Code sử dụng đúng PHP 8.2 của WampServer thay vì PHP 8.0.*

### Bước 3: Mở Terminal Frontend (Cửa sổ 2)
Bấm dấu **`+`** (Split Terminal hoặc New Terminal) bên cạnh, chạy lệnh:
```powershell
cd FE
npm run dev
```

### Bước 4: Mở trình duyệt
Truy cập: [http://localhost:3000/login](http://localhost:3000/login)

---

## Cách 3: Dùng tính năng Task có sẵn trong VS Code
1. Nhấn phím `Ctrl + Shift + B` (hoặc vào menu `Terminal` -> `Run Build Task`).
2. Chọn **`Chay Toan Bo He Thong (Backend + Frontend)`**.
3. VS Code sẽ tự động chia 2 cửa sổ terminal chạy song song cả Backend và Frontend!
