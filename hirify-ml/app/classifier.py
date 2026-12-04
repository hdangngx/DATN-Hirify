"""Local binary checkpoint with an explicit, uncalibrated API risk adapter."""
from functools import lru_cache
from pathlib import Path
import json
import logging
import math
import os

from app.preprocessing import (MAX_TOKENS, PREPROCESSING_VERSION, encode_text, validate_config)
from app.runtime import select_device

LABELS = ("SAFE", "SCAM")


class ModelNotReady(RuntimeError):
    pass


def risk_decision(risk, low=None, high=None):
    low = float(os.getenv("HIRIFY_ML_SAFE_THRESHOLD", "0.35")) if low is None else low
    high = float(os.getenv("HIRIFY_ML_SCAM_THRESHOLD", "0.75")) if high is None else high
    if not all(math.isfinite(v) for v in (risk, low, high)) or not 0 <= risk <= 1 or not 0 < low < high < 1:
        raise ValueError("Expected finite risk and 0 < safe threshold < scam threshold < 1")
    label = "SAFE" if risk < low else "SCAM" if risk >= high else "SUSPICIOUS"
    # SUSPICIOUS is an abstention band, not a learned third class.
    return {"label": label, "confidence": max(risk, 1 - risk),
            "scores": {"SAFE": 1 - risk, "SUSPICIOUS": 0.0, "SCAM": risk}}


@lru_cache(maxsize=1)
def load_classifier():
    directory = os.getenv("HIRIFY_ML_MODEL_DIR", "").strip()
    if not directory:
        raise ModelNotReady("HIRIFY_ML_MODEL_DIR is not configured")
    path = Path(directory).expanduser().resolve()
    try:
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
        metadata = json.loads((path / "readiness.json").read_text())
        if metadata.get("preprocessing") != PREPROCESSING_VERSION or metadata.get("evaluated") is not True:
            raise ValueError("Checkpoint requires matching preprocessing and recorded evaluation")
        tokenizer = AutoTokenizer.from_pretrained(str(path), local_files_only=True, use_fast=False)
        model = AutoModelForSequenceClassification.from_pretrained(str(path), local_files_only=True)
        if model.config.num_labels != 2 or tuple(model.config.id2label[i] for i in range(2)) != LABELS:
            raise ValueError("Expected SAFE=0, SCAM=1")
        validate_config(model.config)
        device = select_device()
        model.to(device).eval()
        logging.getLogger(__name__).info("ML inference device: %s", device)
        return tokenizer, model, path.name
    except Exception as exc:
        raise ModelNotReady("Unable to load an evaluated local binary checkpoint") from exc


def classify_text(text):
    try:
        import torch
        tokenizer, model, version = load_classifier()
        encoded = tokenizer.pad([encode_text(text, tokenizer)], return_tensors="pt")
        encoded = {key: value.to(model.device) for key, value in encoded.items()}
        with torch.inference_mode():
            risk = float(torch.softmax(model(**encoded).logits[0], dim=-1)[1].cpu())
        return {**risk_decision(risk), "model_version": version}
    except ModelNotReady:
        raise
    except Exception as exc:
        raise ModelNotReady("Inference or preprocessing unavailable") from exc
