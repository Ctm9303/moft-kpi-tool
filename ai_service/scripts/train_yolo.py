"""
Script: train_yolo.py
Mục đích: Huấn luyện mô hình YOLOv8 nhận diện lon/chai bia Heineken & Đối thủ
bằng thư viện Ultralytics. Tự động lưu mô hình tốt nhất vào thư mục models/best.pt
"""

import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "dataset" / "data.yaml"
MODELS_DIR = BASE_DIR / "models"
MODELS_DIR.mkdir(exist_ok=True)

try:
    from ultralytics import YOLO
    import torch
except ImportError:
    print("[!] Thư viện 'ultralytics' hoặc 'torch' chưa được cài đặt.")
    print("[*] Vui lòng chạy: pip install ultralytics torch")
    sys.exit(1)

def train_model(epochs=100, batch_size=16, img_size=640, model_type="yolov8n.pt"):
    device = "0" if torch.cuda.is_available() else "cpu"
    print(f"[*] Thiết bị huấn luyện đang dùng: {device.upper()} ({torch.cuda.get_device_name(0) if device != 'cpu' else 'CPU'})")
    print(f"[*] Cấu hình dữ liệu: {YAML_PATH}")

    # Khởi tạo mô hình nền YOLOv8
    model = YOLO(model_type)

    # Bắt đầu huấn luyện
    print(f"[*] Bắt đầu huấn luyện {epochs} epochs với batch={batch_size}...")
    results = model.train(
        data=str(YAML_PATH),
        epochs=epochs,
        batch=batch_size,
        imgsz=img_size,
        device=device,
        project=str(BASE_DIR / "runs"),
        name="heineken_detection",
        save=True,
    )

    # Sao chép model tốt nhất về models/best.pt
    best_pt = BASE_DIR / "runs" / "heineken_detection" / "weights" / "best.pt"
    if best_pt.exists():
        target_pt = MODELS_DIR / "best.pt"
        import shutil
        shutil.copy2(best_pt, target_pt)
        print(f"[✓] ĐÃ LƯU MODEL TỐT NHẤT THÀNH CÔNG: {target_pt}")
    else:
        print("[!] Không tìm thấy best.pt sau khi train.")

if __name__ == "__main__":
    # Tham số mặc định: 50 epochs để test trước
    train_model(epochs=50, batch_size=8, img_size=640, model_type="yolov8n.pt")
