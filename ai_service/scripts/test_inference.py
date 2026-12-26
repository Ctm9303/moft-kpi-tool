"""
Script: test_inference.py
Mục đích: Chạy thử nghiệm nhận diện trên 1 ảnh chụp quầy kệ bất kỳ,
đếm số mặt (Facing), tính toán Fair Share (%) và vẽ bounding box lưu vào outputs/
"""

import sys
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
OUTPUTS_DIR = BASE_DIR / "outputs"
OUTPUTS_DIR.mkdir(exist_ok=True)

try:
    from ultralytics import YOLO
    import cv2
except ImportError:
    print("[!] Vui lòng cài đặt: pip install ultralytics opencv-python")
    sys.exit(1)

def run_test(image_path=None):
    # Tìm file model: ưu tiên best.pt, nếu chưa train thì dùng yolov8n.pt có sẵn
    model_path = MODELS_DIR / "best.pt"
    if not model_path.exists():
        print("[*] Chưa có models/best.pt, sử dụng mô hình gốc yolov8n.pt để kiểm tra...")
        model_path = "yolov8n.pt"
    else:
        print(f"[✓] Sử dụng mô hình chuyên biệt: {model_path}")

    model = YOLO(str(model_path))

    # Nếu không truyền ảnh thì tìm ảnh đầu tiên trong raw_images
    if not image_path:
        raw_imgs = list((BASE_DIR / "dataset" / "raw_images").glob("*.*"))
        if raw_imgs:
            image_path = raw_imgs[0]
        else:
            print("[!] Không tìm thấy ảnh nào trong dataset/raw_images/. Vui lòng copy 1 ảnh vào hoặc truyền đường dẫn.")
            return

    image_path = Path(image_path)
    print(f"[*] Đang nhận diện ảnh: {image_path.name}")

    results = model.predict(source=str(image_path), conf=0.35, save=False)
    result = results[0]

    # Đếm số lượng sản phẩm phát hiện
    detected_counts = {}
    total_heineken = 0
    total_competitor = 0

    for box in result.boxes:
        cls_id = int(box.cls[0].item())
        cls_name = result.names.get(cls_id, f"Class_{cls_id}")
        detected_counts[cls_name] = detected_counts.get(cls_name, 0) + 1

        if "competitor" in cls_name.lower() or "sabeco" in cls_name.lower():
            total_competitor += 1
        else:
            total_heineken += 1

    total_facing = total_heineken + total_competitor
    fs_percentage = round((total_heineken / total_facing) * 100, 1) if total_facing > 0 else 0

    print("=" * 55)
    print("           KẾT QUẢ NHẬN DIỆN TỰ ĐỘNG (AI RESULT)")
    print("=" * 55)
    for name, cnt in detected_counts.items():
        print(f"  • {name:32}: {cnt} mặt")
    print("-" * 55)
    print(f"  Tổng mặt Heineken  : {total_heineken} mặt")
    print(f"  Tổng mặt Đối thủ   : {total_competitor} mặt")
    print(f"  Fair Share (FS %)  : {fs_percentage}%")
    print("=" * 55)

    # Lưu ảnh có vẽ bounding box vào outputs/
    output_img_path = OUTPUTS_DIR / f"detected_{image_path.stem}.jpg"
    annotated_frame = result.plot()
    cv2.imwrite(str(output_img_path), annotated_frame)
    print(f"[✓] Đã lưu ảnh kết quả nhận diện tại: {output_img_path}")

if __name__ == "__main__":
    img_arg = sys.argv[1] if len(sys.argv) > 1 else None
    run_test(img_arg)
