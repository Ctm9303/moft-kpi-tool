import os
import gradio as gr
import uvicorn
from fastapi import FastAPI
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
        - Health check: `GET /gradio_api/moft/health`
        - Nhận diện sản phẩm (10 nhãn): `POST /gradio_api/moft/api/ai/detect`
        """
    )
    btn = gr.Button("Kiểm tra Model AI")
    out = gr.Textbox(label="Kết quả")
    btn.click(fn=check_gpu_model, outputs=out)

root_app = FastAPI()
root_app.mount("/gradio_api/moft", fastapi_app)
app = gr.mount_gradio_app(root_app, status_ui, path="/ui")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=7861)
