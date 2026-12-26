"""
Entrypoint cho Hugging Face Spaces (SDK: Gradio - ZeroGPU Free).
Giữ nguyên toàn bộ REST API FastAPI (/health, /api/ai/detect, /outputs) từ app_api.py
và khai báo hàm @spaces.GPU theo yêu cầu khởi động của Hugging Face ZeroGPU.
"""

import os
import gradio as gr
import uvicorn
from app_api import app as fastapi_app, get_model

try:
    import spaces
    gpu_decorator = spaces.GPU
except Exception:
    def gpu_decorator(fn):
        return fn


@gpu_decorator
def check_gpu_model():
    m = get_model()
    return f"MOFT YOLOv8 Ready ({len(getattr(m, 'names', {}))} classes)"


with gr.Blocks(title="MOFT Heineken AI Detection") as status_ui:
    gr.Markdown(
        """
        # 🍺 MOFT Heineken YOLOv8 Detection API
        Trạng thái: **ONLINE**
        - Health check: `GET /health`
        - Nhận diện sản phẩm (10 nhãn): `POST /api/ai/detect`
        """
    )
    btn = gr.Button("Kiểm tra Model AI")
    out = gr.Textbox(label="Kết quả")
    btn.click(fn=check_gpu_model, outputs=out)

# Mount Gradio tại /ui để giữ nguyên GET / và POST /api/ai/detect của FastAPI
app = gr.mount_gradio_app(fastapi_app, status_ui, path="/ui")

if __name__ == "__main__":
    port = int(os.environ.get("GRADIO_SERVER_PORT", os.environ.get("PORT", 7860)))
    uvicorn.run(app, host="0.0.0.0", port=port)
