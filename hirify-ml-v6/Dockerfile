FROM python:3.11-slim

ARG PYTORCH_VARIANT=cpu
ARG TARGETARCH

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install PyTorch 2.8.0 matching CPU (default, amd64 & arm64) or NVIDIA CUDA (amd64) without changing model logic.
RUN if [ "$PYTORCH_VARIANT" = "cuda" ] && [ "$TARGETARCH" = "amd64" ]; then \
      pip install --no-cache-dir "torch==2.8.0" --index-url https://download.pytorch.org/whl/cu126; \
    else \
      pip install --no-cache-dir "torch==2.8.0" --index-url https://download.pytorch.org/whl/cpu; \
    fi

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py model_core.py risk_rules.py ./

RUN groupadd --system appuser && useradd --system --gid appuser --create-home appuser \
    && mkdir -p /models/hirify_emscad_virecax_fulltext/full \
    && chown -R appuser:appuser /app /models

ENV HF_HUB_OFFLINE=1 \
    TOKENIZERS_PARALLELISM=false \
    PYTHONUNBUFFERED=1 \
    HIRIFY_MODEL_DIR=/models/hirify_emscad_virecax_fulltext/full \
    HIRIFY_DEVICE=cpu

USER appuser

EXPOSE 8006

HEALTHCHECK --interval=15s --timeout=5s --start-period=120s --retries=10 \
  CMD curl -fsS http://127.0.0.1:8006/health || exit 1

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8006", "--workers", "1"]
