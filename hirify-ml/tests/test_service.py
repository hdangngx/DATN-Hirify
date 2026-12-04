import os
from fastapi.testclient import TestClient
from app.classifier import ModelNotReady, MAX_TOKENS
from app.main import app

client = TestClient(app)


def test_missing_model_is_not_reported_as_safe(monkeypatch):
    monkeypatch.setenv("HIRIFY_ML_API_KEY", "internal-test-key")
    monkeypatch.delenv("HIRIFY_ML_MODEL_DIR", raising=False)
    response = client.post(
        "/v1/moderation/jobs",
        headers={"x-api-key": "internal-test-key"},
        json={"text": "Nhân viên kế toán tại Hà Nội"},
    )
    assert response.status_code == 503
    assert "model unavailable" in response.json()["detail"].lower()


def test_internal_api_rejects_unauthorized_requests(monkeypatch):
    monkeypatch.setenv("HIRIFY_ML_API_KEY", "internal-test-key")
    response = client.post(
        "/v1/moderation/jobs",
        json={"text": "Nhân viên kế toán tại Hà Nội"},
    )
    assert response.status_code == 401


def test_request_size_is_validated(monkeypatch):
    monkeypatch.setenv("HIRIFY_ML_API_KEY", "internal-test-key")
    response = client.post(
        "/v1/moderation/jobs",
        headers={"x-api-key": "internal-test-key"},
        json={"text": "a"},
    )
    assert response.status_code == 422


def test_production_requires_api_key(monkeypatch):
    monkeypatch.delenv("HIRIFY_ML_API_KEY", raising=False)
    monkeypatch.setenv("HIRIFY_ML_ENV", "production")
    response = client.post("/v1/moderation/jobs", json={"text": "Nhân viên kế toán"})
    assert response.status_code == 503


def test_scored_prediction_contract(monkeypatch):
    monkeypatch.setenv("HIRIFY_ML_API_KEY", "internal-test-key")
    monkeypatch.setattr(
        "app.main.classify_text",
        lambda text: {
            "label": "SUSPICIOUS",
            "confidence": 0.7,
            "scores": {"SAFE": 0.2, "SUSPICIOUS": 0.7, "SCAM": 0.1},
            "model_version": "test-model",
        },
    )
    response = client.post(
        "/v1/moderation/jobs",
        headers={"x-api-key": "internal-test-key"},
        json={"text": "Bài tuyển dụng thử nghiệm"},
    )
    assert response.status_code == 200
    assert response.json()["label"] == "SUSPICIOUS"
