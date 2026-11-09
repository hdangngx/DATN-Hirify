"""Inference with a locally fine-tuned Transformer checkpoint.

No model is bundled or downloaded at request time. Missing models are explicit
errors, never a fake "SAFE" prediction.
"""
from functools import lru_cache
from pathlib import Path
import os

LABELS = ("SAFE", "SUSPICIOUS", "SCAM")
MAX_TOKENS = 256


class ModelNotReady(RuntimeError):
    """A usable and validated fine-tuned classifier has not been configured."""


@lru_cache(maxsize=1)
def load_classifier():
    model_dir = os.getenv("HIRIFY_ML_MODEL_DIR", "").strip()
    if not model_dir:
        raise ModelNotReady("HIRIFY_ML_MODEL_DIR is not configured")

    path = Path(model_dir).expanduser().resolve()
    if not path.is_dir() or not (path / "config.json").is_file():
        raise ModelNotReady("A local fine-tuned checkpoint was not found")

    try:
        from transformers import AutoModelForSequenceClassification, AutoTokenizer

        tokenizer = AutoTokenizer.from_pretrained(str(path), local_files_only=True)
        model = AutoModelForSequenceClassification.from_pretrained(
            str(path), local_files_only=True
        )
        labels = tuple(str(model.config.id2label[i]).upper() for i in range(3))
        if set(labels) != set(LABELS) or len(labels) != len(LABELS):
            raise ModelNotReady("Checkpoint labels do not match the moderation taxonomy")
        model.eval()
        return tokenizer, model, labels, path.name
    except ModelNotReady:
        raise
    except Exception as exc:
        raise ModelNotReady("Unable to load the configured fine-tuned checkpoint") from exc


def classify_text(text: str) -> dict:
    tokenizer, model, labels, model_version = load_classifier()

    import torch

    encoded = tokenizer(
        text, truncation=True, max_length=MAX_TOKENS, return_tensors="pt"
    )
    with torch.inference_mode():
        logits = model(**encoded).logits[0]
        probabilities = torch.softmax(logits, dim=-1).tolist()

    scores = {label: round(float(probabilities[i]), 6) for i, label in enumerate(labels)}
    winning_index = max(range(len(probabilities)), key=lambda i: probabilities[i])
    return {
        "label": labels[winning_index],
        "confidence": round(float(probabilities[winning_index]), 6),
        "scores": scores,
        "model_version": model_version,
    }
