"""Authenticated, internal-only HTTP interface for job-text classification."""
import hmac
import os

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from app.classifier import ModelNotReady, classify_text

app = FastAPI(title="Hirify Job Moderation ML", version="0.1.0")


class PredictRequest(BaseModel):
    text: str = Field(min_length=3, max_length=20000)


class PredictResponse(BaseModel):
    label: str
    confidence: float
    scores: dict[str, float]
    model_version: str


@app.get("/health")
def health():
    configured = bool(os.getenv("HIRIFY_ML_MODEL_DIR", "").strip())
    return {"status": "configured" if configured else "model_not_configured"}


@app.post("/v1/moderation/jobs", response_model=PredictResponse)
def moderate_job(payload: PredictRequest, x_api_key: str | None = Header(default=None)):
    expected_key = os.getenv("HIRIFY_ML_API_KEY", "")
    production = os.getenv("HIRIFY_ML_ENV", "development").lower() == "production"

    if not expected_key and production:
        raise HTTPException(status_code=503, detail="Moderation API key is not configured")
    if expected_key and not hmac.compare_digest(x_api_key or "", expected_key):
        raise HTTPException(status_code=401, detail="Invalid moderation API key")

    if not payload.text.strip():
        raise HTTPException(status_code=422, detail="Job content cannot be blank")
    try:
        return classify_text(payload.text)
    except ModelNotReady:
        raise HTTPException(status_code=503, detail="Fine-tuned moderation model unavailable")
