---
title: MOFT Heineken AI Detection
emoji: 🍺
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# MOFT Heineken YOLOv8 Detection API

Microservice nhận diện 10 nhãn sản phẩm bia Heineken / Tiger / Đối thủ / Ủ đảo / Thùng cho hệ thống Smollan Vietnam — Heineken MOFT.

- **Healthcheck:** `GET /health`
- **Detect API:** `POST /api/ai/detect` (`multipart/form-data`, field `files` hoặc `file`)
