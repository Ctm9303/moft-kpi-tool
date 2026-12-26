"""
Script: prepare_data.py
Mục đích: Tự động quét ảnh và file nhãn trong raw_images & labels,
sau đó phân chia vào train/ (80%) và val/ (20%) phục vụ huấn luyện YOLOv8.
"""

import os
import shutil
import random
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"
RAW_IMAGES_DIR = DATASET_DIR / "raw_images"
LABELS_DIR = DATASET_DIR / "labels"

TRAIN_IMG = DATASET_DIR / "train" / "images"
TRAIN_LBL = DATASET_DIR / "train" / "labels"
VAL_IMG = DATASET_DIR / "val" / "images"
VAL_LBL = DATASET_DIR / "val" / "labels"

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

def prepare_splits(train_ratio=0.8):
    for p in [TRAIN_IMG, TRAIN_LBL, VAL_IMG, VAL_LBL]:
        p.mkdir(parents=True, exist_ok=True)

    images = [f for f in RAW_IMAGES_DIR.rglob("*") if f.is_file() and f.suffix.lower() in VALID_EXTENSIONS]
    if not images:
        print("[!] Chưa có ảnh trong thư mục: dataset/raw_images/")
        print("[*] Hãy copy các ảnh chụp quầy kệ thực tế vào thư mục dataset/raw_images/ trước khi chạy.")
        return

    print(f"[*] Tìm thấy {len(images)} ảnh trong raw_images (bao gồm các thư mục con).")
    random.seed(42)
    random.shuffle(images)

    split_idx = int(len(images) * train_ratio)
    train_imgs = images[:split_idx]
    val_imgs = images[split_idx:]

    # Lập chỉ mục toàn bộ file nhãn .txt trong dataset/labels (hỗ trợ cả thư mục con)
    label_map = {p.stem: p for p in LABELS_DIR.rglob("*.txt") if p.is_file()}

    def copy_pair(img_path, dest_img_dir, dest_lbl_dir):
        shutil.copy2(img_path, dest_img_dir / img_path.name)
        label_file = label_map.get(img_path.stem)
        if label_file and label_file.exists():
            shutil.copy2(label_file, dest_lbl_dir / f"{img_path.stem}.txt")

    for img in train_imgs:
        copy_pair(img, TRAIN_IMG, TRAIN_LBL)
    for img in val_imgs:
        copy_pair(img, VAL_IMG, VAL_LBL)

    print(f"[✓] Đã phân chia thành công:")
    print(f"    - Tập Huấn Luyện (Train): {len(train_imgs)} ảnh -> {TRAIN_IMG}")
    print(f"    - Tập Kiểm Tra (Val):      {len(val_imgs)} ảnh -> {VAL_IMG}")

if __name__ == "__main__":
    prepare_splits()
