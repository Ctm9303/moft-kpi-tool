"""
FastAPI Microservice: app_api.py
Chạy độc lập trên cổng 8001 để phục vụ nhận diện lon/chai bia cho Web Portal & Admin.
Lệnh khởi động: uvicorn app_api:app --host 127.0.0.1 --port 8001 --reload
"""

import os
import shutil
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Dict, Any, List, Optional

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
OUTPUTS_DIR = BASE_DIR / "outputs"
OUTPUTS_DIR.mkdir(exist_ok=True)

# Khởi tạo model YOLO
model = None

def get_model():
    global model
    if model is None:
        try:
            from ultralytics import YOLO
            best_model = MODELS_DIR / "best.pt"
            model_path = str(best_model) if best_model.exists() else "yolo26n.pt"
            print(f"[*] Khởi tạo mô hình AI từ: {model_path}")
            model = YOLO(model_path)
        except Exception as e:
            print(f"[!] Lỗi nạp model: {e}")
            raise HTTPException(status_code=500, detail=f"Không thể khởi tạo mô hình YOLOv8: {e}")
    return model

@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Nạp sẵn model lúc khởi động để lần gọi /api/ai/detect đầu tiên không bị timeout 30s của proxy
    try:
        get_model()
    except Exception as e:
        print(f"[!] Cảnh báo nạp model khi khởi động: {e}")
    yield

app = FastAPI(
    title="Heineken MOFT AI Detection Service",
    description="Microservice YOLOv8 nhận diện lon/chai bia Heineken, Tiger và Đối thủ từ ảnh chụp quầy kệ",
    version="1.0.0",
    lifespan=lifespan,
)

# Kích hoạt CORS để Next.js (port 3000) và Laravel (port 8000) có thể gọi trực tiếp
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Phục vụ xem ảnh outputs
app.mount("/outputs", StaticFiles(directory=str(OUTPUTS_DIR)), name="outputs")

@app.get("/")
def index():
    return {
        "service": "MOFT Heineken YOLOv8 Detection API",
        "status": "RUNNING",
        "port": 8001,
        "endpoints": {
            "detect": "POST /api/ai/detect",
            "health": "GET /health"
        }
    }

@app.get("/health")
def health_check():
    return {"status": "ok", "model_loaded": model is not None}

@app.post("/api/ai/detect")
async def detect_facings(
    files: Optional[List[UploadFile]] = File(None),
    file: Optional[UploadFile] = File(None),
):
    """
    Nhận diện thực tế trên từng ảnh được upload (hỗ trợ 1 hoặc nhiều ảnh):
    - Bắt buộc phải có ít nhất 1 ảnh
    - Chạy YOLOv8 thực tế trên từng ảnh, lưu ảnh kết quả có bounding box
    - Trả về chi tiết từng ảnh (đếm được gì, số lượng bao nhiêu) và tổng hợp
    """
    upload_list: List[UploadFile] = []
    if files:
        upload_list.extend(files)
    if file:
        upload_list.append(file)

    if not upload_list:
        raise HTTPException(status_code=400, detail="Vui lòng gửi ít nhất 1 ảnh để AI nhận diện.")

    best_model = MODELS_DIR / "best.pt"
    model_used = "best.pt (Custom)" if best_model.exists() else "yolo26n.pt (Pretrained)"
    yolo_model = get_model()

    per_image_results = []
    agg_skus: Dict[str, int] = {}
    agg_heineken_labels = set()
    agg_competitor_labels = set()

    for idx, up in enumerate(upload_list):
        if not up.content_type or not up.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail=f"File '{up.filename}' không phải hình ảnh hợp lệ.")

        uid = uuid.uuid4().hex[:8]
        safe_name = Path(up.filename or f"image_{idx+1}.jpg").name
        temp_input = OUTPUTS_DIR / f"temp_{uid}_{safe_name}"
        with open(temp_input, "wb") as buffer:
            shutil.copyfileobj(up.file, buffer)

        try:
            results = yolo_model.predict(source=str(temp_input), conf=0.10, device="cpu", save=False)
            result = results[0]

            detected_skus: Dict[str, int] = {}
            img_heineken_labels = set()
            img_competitor_labels = set()

            OWN_KEYWORDS = ("heineken", "heniken", "tiger", "larue", "bivina", "edelweiss", "strongbow", "bia viet", "bia_viet", "loc", "thung", "u dao")

            for box in result.boxes:
                cls_id = int(box.cls[0].item())
                cls_name = result.names.get(cls_id, f"Object_{cls_id}")
                detected_skus[cls_name] = detected_skus.get(cls_name, 0) + 1
                agg_skus[cls_name] = agg_skus.get(cls_name, 0) + 1

                lower_name = cls_name.lower()
                if any(k in lower_name for k in OWN_KEYWORDS):
                    img_heineken_labels.add(cls_name)
                    agg_heineken_labels.add(cls_name)
                else:
                    # Các sản phẩm không thuộc nhóm mình (Pepsi, Coca, Saigon, Budweiser...) tính là đối thủ
                    img_competitor_labels.add(cls_name)
                    agg_competitor_labels.add(cls_name)

            img_heineken = len(img_heineken_labels)
            img_competitor = len(img_competitor_labels)
            img_total = img_heineken + img_competitor
            img_fs = round((img_heineken / img_total) * 100, 1) if img_total > 0 else 0.0

            result_filename = f"detected_{uid}_{safe_name}"
            result_filepath = OUTPUTS_DIR / result_filename
            result.plot(save=True, filename=str(result_filepath))
            image_url = f"/ai-api/outputs/{result_filename}"

            per_image_results.append({
                "index": idx + 1,
                "filename": safe_name,
                "result_image_url": image_url,
                "detected_skus": {k: "Có" for k in detected_skus.keys()},
                "present_products": sorted(list(detected_skus.keys())),
                "total_objects": len(detected_skus),
                "total_heineken": img_heineken,
                "total_competitor": img_competitor,
                "fair_share_percentage": img_fs,
            })
        except HTTPException:
            raise
        except Exception as e:
            print(f"[!] Lỗi nhận diện ảnh '{safe_name}': {e}")
            raise HTTPException(status_code=500, detail=f"Lỗi xử lý ảnh '{safe_name}': {e}")
        finally:
            if temp_input.exists():
                try:
                    os.remove(temp_input)
                except Exception:
                    pass

    agg_heineken = len(agg_heineken_labels)
    agg_competitor = len(agg_competitor_labels)
    agg_facings = agg_heineken + agg_competitor
    agg_fs = round((agg_heineken / agg_facings) * 100, 1) if agg_facings > 0 else 0.0

    return {
        "success": True,
        "model_used": model_used,
        "total_images": len(per_image_results),
        "images": per_image_results,
        "total_heineken": agg_heineken,
        "total_competitor": agg_competitor,
        "total_facings": agg_facings,
        "fair_share_percentage": agg_fs,
        "detected_skus": agg_skus,
        "result_image_url": per_image_results[0]["result_image_url"],
        "message": f"AI ({model_used}) đã nhận diện thực tế {len(per_image_results)} ảnh!"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app_api:app", host="127.0.0.1", port=8001, reload=True)
