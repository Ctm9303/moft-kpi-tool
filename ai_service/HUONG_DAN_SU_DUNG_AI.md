# HƯỚNG DẪN TRIỂN KHAI VÀ SỬ DỤNG HỆ THỐNG AI NHẬN DIỆN LON/CHAI BIA
**Dự án:** MOFT KPI Tool (Heineken - Smollan)  
**Vị trí thư mục độc lập:** `C:\Users\ctmde\OneDrive\Desktop\Duan\ai_service`

---

## 1. TÍNH ĐỘC LẬP VÀ AN TOÀN TUYỆT ĐỐI
* Thư mục này được tạo **hoàn toàn riêng biệt** tại `C:\Users\ctmde\OneDrive\Desktop\Duan\ai_service`.
* **Không đụng chạm vào mã nguồn của `backend` (Laravel) hay `FE` (Next.js)**.
* **Nếu có sai sót hoặc bạn không muốn dùng:** Bạn chỉ cần nhấn `Delete` xóa thư mục `ai_service` này là hệ thống website chính vẫn chạy bình thường 100%, không bị ảnh hưởng hay lỗi bài làm.

---

## 2. CẤU TRÚC THƯ MỤC
```
C:\Users\ctmde\OneDrive\Desktop\Duan\ai_service\
│
├── dataset/                     # Thư mục chứa dữ liệu ảnh và nhãn
│   ├── raw_images/              # NƠI BẠN COPY CÁC ẢNH CHỤP THỰC TẾ VÀO ĐÂY
│   ├── labels/                  # File nhãn định dạng YOLO (.txt)
│   ├── train/                   # Tập huấn luyện (80% ảnh & nhãn)
│   ├── val/                     # Tập kiểm thử (20% ảnh & nhãn)
│   └── data.yaml                # File định nghĩa 17 nhóm sản phẩm bia
│
├── models/                      # Chứa file mô hình sau khi train (best.pt)
├── outputs/                     # Chứa các ảnh kết quả sau khi AI đã vẽ khung nhận diện
│
├── scripts/
│   ├── prepare_data.py          # Tự động chia ảnh từ raw_images vào train/val
│   ├── train_yolo.py            # Huấn luyện mô hình YOLOv8
│   └── test_inference.py        # Kiểm tra nhận diện 1 ảnh bất kỳ
│
├── app_api.py                   # API Server FastAPI (chạy cổng 8001) phục vụ Web
└── requirements.txt             # Danh sách thư viện Python
```

---

## 3. CÁC BƯỚC BẮT ĐẦU SỬ DỤNG

### Bước 1: Cài đặt thư viện Python cần thiết
Mở terminal PowerShell tại thư mục `ai_service` và chạy:
```powershell
cd C:\Users\ctmde\OneDrive\Desktop\Duan\ai_service
pip install -r requirements.txt
```

### Bước 2: Thả ảnh chụp quầy kệ thực tế vào thư mục
* Copy tất cả ảnh chụp quầy kệ (Mainshelf), tủ lạnh từ điện thoại hoặc nguồn dữ liệu thực tế vào thư mục:
  `C:\Users\ctmde\OneDrive\Desktop\Duan\ai_service\dataset\raw_images\`

### Bước 3: Gán nhãn sản phẩm (Labeling)
* Có thể dùng công cụ web miễn phí nhanh nhất là **[Roboflow.com](https://roboflow.com)**:
  1. Tạo project Object Detection trên Roboflow.
  2. Tải ảnh từ thư mục `raw_images` lên.
  3. Khoanh vùng các lon/chai bia theo đúng danh sách nhãn trong file `dataset/data.yaml` (ví dụ: `heineken_silver_can`, `tiger_crystal_can`, `competitor_sabeco_333`...).
  4. Xuất dữ liệu định dạng **YOLOv8** và tải về giải nén vào thư mục `dataset/`.

### Bước 4: Tự động phân chia tập Train / Val
Chạy lệnh:
```powershell
python scripts/prepare_data.py
```

### Bước 5: Bắt đầu huấn luyện mô hình (Training)
Chạy lệnh:
```powershell
python scripts/train_yolo.py
```
* Sau khi train xong, file mô hình tốt nhất sẽ tự động được lưu vào:
  `models/best.pt`

### Bước 6: Kiểm tra thử nghiệm nhận diện ảnh (Test)
Chạy lệnh:
```powershell
python scripts/test_inference.py
```
* Kết quả đếm số lượng lon Heineken, Tiger, Đối thủ và tỷ lệ Fair Share (%) sẽ in ra màn hình.
* Ảnh có vẽ khung viền (Bounding Box) xanh/đỏ sẽ được lưu tại: `outputs/detected_xxx.jpg`.

### Bước 7: Khởi động Microservice API (Cổng 8001)
Khi muốn kết nối với Website để tự động điền số liệu:
```powershell
python app_api.py
```
* API chạy tại: `http://127.0.0.1:8001`
* Tài liệu Swagger API kiểm tra trực tiếp trên trình duyệt: `http://127.0.0.1:8001/docs`
