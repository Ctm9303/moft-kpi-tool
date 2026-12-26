FROM python:3.11-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Cài PyTorch CPU + YOLOv8 + FastAPI (dùng opencv-python-headless cho môi trường Linux container)
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir \
       --extra-index-url https://download.pytorch.org/whl/cpu \
       torch torchvision \
    && pip install --no-cache-dir \
       ultralytics>=8.0.0 \
       fastapi>=0.100.0 \
       uvicorn>=0.22.0 \
       python-multipart>=0.0.6 \
       opencv-python-headless>=4.8.0 \
       pillow>=10.0.0 \
       pydantic>=2.0.0 \
       pyyaml>=6.0 \
       requests>=2.31.0

COPY app_api.py ./
COPY models/ ./models/

RUN mkdir -p /app/outputs && chmod -R 777 /app/outputs

# Hugging Face Spaces mặc định yêu cầu cổng 7860
ENV PORT=7860
EXPOSE 7860

CMD ["sh", "-c", "uvicorn app_api:app --host 0.0.0.0 --port ${PORT:-7860}"]
