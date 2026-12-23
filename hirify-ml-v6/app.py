import os
import threading
from contextlib import asynccontextmanager
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"

import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from transformers import AutoTokenizer

import risk_rules as rules
from model_core import FullTextClassifier, MAX_LENGTH, OVERLAP, make_windows

assert rules.RULE_VERSION == "vi-text-rules-0.1.0"

THRESHOLD = 0.23
MAX_WINDOWS = 128

MODEL_DIR = Path(
    os.getenv("HIRIFY_MODEL_DIR", "/models/hirify_emscad_virecax_fulltext/full")
)


def resolve_device() -> torch.device:
    requested = os.getenv("HIRIFY_DEVICE", "cpu").strip().lower()
    if requested == "auto":
        if torch.cuda.is_available():
            return torch.device("cuda")
        if torch.backends.mps.is_available():
            return torch.device("mps")
        return torch.device("cpu")
    if requested == "cuda" and not torch.cuda.is_available():
        raise RuntimeError(
            "HIRIFY_DEVICE=cuda requested, but CUDA is not available in this container."
        )
    if requested == "mps" and not torch.backends.mps.is_available():
        raise RuntimeError(
            "HIRIFY_DEVICE=mps requested, but MPS is not available in this container."
        )
    return torch.device(requested)


device = resolve_device()
lock = threading.Lock()

model = None
tokenizer = None
load_error = None

MODEL_INFO = {
    "version": "hybrid-v6",
    "language": "vi",
    "model": "XLM-R EMSCAD + ViReCAX Full-text",
    "threshold": THRESHOLD,
    "max_length": MAX_LENGTH,
    "overlap": OVERLAP,
    "aggregation": "learned_attention",
    "rule_version": rules.RULE_VERSION,
    "device": str(device),
    "score_type": "uncalibrated_risk_score",
    "automated_action_allowed": False,
}


def validate_model_dir(model_dir: Path) -> str | None:
    required = [
        model_dir / "best_model.pt",
        model_dir / "encoder_config" / "config.json",
        model_dir / "tokenizer" / "tokenizer_config.json",
    ]
    missing = [str(p) for p in required if not p.exists()]
    if missing:
        return (
            f"Missing Hybrid V6 model artifacts in {model_dir}: {', '.join(missing)}. "
            "Mount or copy the trained hirify_emscad_virecax_fulltext/full weights before starting."
        )
    return None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model, tokenizer, load_error

    err = validate_model_dir(MODEL_DIR)
    if err:
        load_error = err
        print(f"HYBRID_V6_MODEL_UNAVAILABLE: {err}", flush=True)
        yield
        return

    try:
        loaded_tokenizer = AutoTokenizer.from_pretrained(
            MODEL_DIR / "tokenizer",
            local_files_only=True,
        )

        loaded_model = FullTextClassifier(MODEL_DIR)

        state = torch.load(
            MODEL_DIR / "best_model.pt",
            map_location="cpu",
            weights_only=True,
        )

        loaded_model.load_state_dict(state, strict=True)
        del state

        loaded_model.to(device)
        loaded_model.eval()

        tokenizer = loaded_tokenizer
        model = loaded_model
        load_error = None
        print(f"HYBRID_V6_MODEL_READY (device={device})", flush=True)
    except Exception as exc:
        model = None
        tokenizer = None
        load_error = f"Failed to load Hybrid V6 model from {MODEL_DIR}: {exc}"
        print(f"HYBRID_V6_MODEL_LOAD_ERROR: {load_error}", flush=True)

    yield


app = FastAPI(
    title="Hirify Hybrid V6",
    version="6.0.0",
    lifespan=lifespan,
)


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(
        min_length=1,
        max_length=50000,
    )


@app.get("/health")
def health():
    if model is not None and tokenizer is not None:
        return {
            "status": "ready",
            "model_info": MODEL_INFO,
        }
    return JSONResponse(
        status_code=503,
        content={
            "status": "unavailable" if load_error else "loading",
            "detail": load_error or "Model is loading",
            "model_info": MODEL_INFO,
        },
    )


@app.post("/v6/analyze")
def analyze(request: AnalyzeRequest):
    if model is None or tokenizer is None:
        raise HTTPException(503, load_error or "Model not ready")

    text = request.text.strip()

    if not text:
        raise HTTPException(422, "Empty text")

    token_count = len(
        tokenizer.encode(
            text,
            add_special_tokens=False,
            truncation=False,
            verbose=False,
        )
    )

    if token_count == 0:
        raise HTTPException(422, "No content tokens")

    windows = make_windows(text, tokenizer)

    if len(windows) > MAX_WINDOWS:
        raise HTTPException(
            422,
            "Input exceeds window limit",
        )

    with lock, torch.inference_mode():
        logits = model(windows, tokenizer)

        score = torch.softmax(
            logits.float(), dim=-1
        )[0, 1].item()

    rule_result = rules.analyze_rules(text)

    matches = rule_result["matches"]

    high = any(
        m["severity"] == "HIGH"
        for m in matches
    )

    medium = any(
        m["severity"] == "MEDIUM"
        for m in matches
    )

    ml_flag = score >= THRESHOLD

    if high:
        priority = "HIGH"
    elif ml_flag or medium:
        priority = "ELEVATED"
    else:
        priority = "STANDARD"

    reasons = [
        m["rule_id"] for m in matches
    ]

    if ml_flag:
        reasons.append("ML_RISK_SIGNAL")

    return {
        "analysis_version": "6.0.0",
        "ml": {
            "fraud_score": score,
            "threshold": THRESHOLD,
            "review_signal": (
                "FLAG_FOR_REVIEW"
                if ml_flag
                else "BELOW_THRESHOLD"
            ),
            "content_token_count": token_count,
            "covered_content_tokens": token_count,
            "window_count": len(windows),
            "window_overlap_content_tokens": OVERLAP,
            "full_content_covered": True,
            "truncated": False,
            "model_info": MODEL_INFO,
        },
        "rules": rule_result,
        "review_priority": priority,
        "priority_reasons": reasons,
        "manual_review_required": True,
        "automated_action_allowed": False,
        "note": (
            "Risk screening aid, not a fraud verdict. "
            "Real-world Vietnamese effectiveness remains unverified."
        ),
    }
