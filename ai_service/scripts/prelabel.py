from pathlib import Path
import shutil
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "dataset" / "raw_images"
OUT_DIR = BASE_DIR / "dataset" / "prelabeled"
IMG_OUT = OUT_DIR / "images"
LBL_OUT = OUT_DIR / "labels"

IMG_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def main() -> None:
    IMG_OUT.mkdir(parents=True, exist_ok=True)
    LBL_OUT.mkdir(parents=True, exist_ok=True)

    model = YOLO("yolo26n.pt")
    images = [p for p in RAW_DIR.rglob("*") if p.is_file() and p.suffix.lower() in IMG_EXTS]

    if not images:
        print(f"Không tìm thấy ảnh nào trong {RAW_DIR}")
        return

    # Lưu classes.txt theo danh sách class của model
    names = model.names
    classes_file = OUT_DIR / "classes.txt"
    classes_file.write_text(
        "\n".join(names[i] for i in sorted(names.keys())),
        encoding="utf-8",
    )

    total_boxes = 0
    for idx, img_path in enumerate(images, start=1):
        rel_name = "_".join(img_path.relative_to(RAW_DIR).parts)
        dst_img = IMG_OUT / rel_name
        shutil.copy2(img_path, dst_img)

        results = model.predict(source=str(dst_img), conf=0.25, verbose=False)
        lines = []
        for r in results:
            if r.boxes is None:
                continue
            for box in r.boxes:
                cls_id = int(box.cls[0].item())
                x, y, w, h = box.xywhn[0].tolist()
                lines.append(f"{cls_id} {x:.6f} {y:.6f} {w:.6f} {h:.6f}")
                total_boxes += 1

        dst_lbl = LBL_OUT / f"{dst_img.stem}.txt"
        dst_lbl.write_text("\n".join(lines), encoding="utf-8")

        if idx % 50 == 0 or idx == len(images):
            print(f"[{idx}/{len(images)}] Đã xử lý, tổng khung: {total_boxes}")

    print(f"Hoàn tất! Ảnh: {IMG_OUT} | Nhãn: {LBL_OUT} | Classes: {classes_file}")


if __name__ == "__main__":
    main()
