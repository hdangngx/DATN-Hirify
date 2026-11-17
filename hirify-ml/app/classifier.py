"""Inference with a locally fine-tuned Transformer checkpoint.
No model is bundled or downloaded at request time. Missing models are explicit
errors, never a fake "SAFE" prediction.
"""
from functools import lru_cache
from pathlib import Path
import os
import re

LABELS = ("SAFE", "SUSPICIOUS", "SCAM")
# MỤC 4.1: Nâng ngưỡng ngữ cảnh tối đa từ 256 lên 512 token (chuẩn tối đa của PhoBERT)
MAX_TOKENS = 512

# Regex phát hiện các đoạn có dấu hiệu cảnh báo cao thường nằm ở thân hoặc đuôi tin tuyển dụng
SUSPICIOUS_REGEX = re.compile(
    r"(?i)(telegram|zalo|inbox|đặt\s*cọc|tiền\s*cọc|nạp\s*tiền|rút\s*tiền|hoa\s*hồng|chiết\s*khấu|"
    r"stk|tài\s*khoản\s*ngân\s*hàng|chuyển\s*khoản|việc\s*nhẹ\s*lương\s*cao|kiếm\s*tiền\s*tại\s*nhà|"
    r"nhiệm\s*vụ|app|tải\s*app|mã\s*giới\s*thiệu)"
)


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


def smart_slice_text(text: str, max_chars: int = 2400) -> str:
    """MỤC 4.2: Chiến lược cắt lát thông minh (Smart Text Slicing).
    
    Tránh hiện tượng cắt cụt từ đầu làm rớt các điều khoản scam, telegram, đặt cọc ở đuôi bài đăng.
    - Giữ lại phần đầu (Head): ngữ cảnh tiêu đề, yêu cầu cơ bản.
    - Tìm và gom các đoạn văn chứa từ khóa nhạy cảm.
    - Giữ lại phần đuôi (Tail): liên hệ, nộp cọc, hướng dẫn nhận việc.
    """
    cleaned = text.strip()
    if len(cleaned) <= max_chars:
        return cleaned

    paragraphs = [p.strip() for p in cleaned.split("\n") if p.strip()]
    if not paragraphs:
        return cleaned[:max_chars]

    # 1. Thu thập các đoạn văn có chứa từ khóa nhạy cảm (Suspicious Snippets)
    suspicious_snippets = []
    for idx, p in enumerate(paragraphs[1:-1], start=1):
        if SUSPICIOUS_REGEX.search(p):
            suspicious_snippets.append(p)

    # 2. Phân bổ dung lượng: Head (40%), Suspicious (25%), Tail (35%)
    head_budget = int(max_chars * 0.40)
    tail_budget = int(max_chars * 0.35)

    head_text = cleaned[:head_budget].rstrip()
    tail_text = cleaned[-tail_budget:].lstrip()

    middle_parts = []
    if suspicious_snippets:
        middle_joined = " ... [Đoạn nghi vấn]: " + " ".join(suspicious_snippets)
        middle_budget = max_chars - len(head_text) - len(tail_text) - 10
        if len(middle_joined) > middle_budget and middle_budget > 20:
            middle_joined = middle_joined[:middle_budget] + "..."
        middle_parts.append(middle_joined)

    if middle_parts:
        return f"{head_text}\n{' '.join(middle_parts)}\n... {tail_text}"
    return f"{head_text}\n... {tail_text}"


def classify_text(text: str) -> dict:
    tokenizer, model, labels, model_version = load_classifier()
    import torch

    # MỤC 4.2: Áp dụng Smart Text Slicing trước khi tokenize
    prepared_text = smart_slice_text(text)

    # MỤC 4.1: Tokenize với MAX_TOKENS = 512
    encoded = tokenizer(
        prepared_text, truncation=True, max_length=MAX_TOKENS, return_tensors="pt"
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