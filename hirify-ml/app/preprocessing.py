"""One deterministic preprocessing path for training and inference."""
import re
import unicodedata
from functools import lru_cache

MODEL_ID = "vinai/phobert-base-v2"
MODEL_REVISION = "af5ac018e26d84d362ff74d1ea2140f201c50845"
MAX_TOKENS = 256
PREPROCESSING_VERSION = "nfc-underthesea-8.3.0-head-risk-tail-v1"
RISK = re.compile(r"telegram|zalo|đặt cọc|nạp tiền|chuyển khoản|tài khoản|hoa hồng|nhiệm vụ", re.I)


class PreprocessingError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def segmenter():
    try:
        from importlib.metadata import version
        if version("underthesea") != "8.3.0":
            raise RuntimeError("Expected underthesea==8.3.0")
        from underthesea import word_tokenize
        return word_tokenize
    except Exception as exc:
        raise PreprocessingError("Vietnamese segmentation dependency unavailable") from exc


def normalize(text):
    return " ".join(unicodedata.normalize("NFC", text).split())


def preprocess(text):
    cleaned = normalize(text)
    if not cleaned:
        raise ValueError("Text cannot be empty")
    try:
        return segmenter()(cleaned, format="text")
    except Exception as exc:
        raise PreprocessingError("Vietnamese segmentation failed") from exc


def validate_config(config):
    # RoBERTa starts non-padding positions at padding_idx + 1.
    capacity = config.max_position_embeddings - config.pad_token_id - 1
    if config.model_type != "roberta" or capacity < MAX_TOKENS:
        raise ValueError("Checkpoint cannot accept 256 PhoBERT tokens")
    return capacity


def encode_text(text, tokenizer):
    segmented = preprocess(text)
    ids = tokenizer.encode(segmented, add_special_tokens=False)
    budget = MAX_TOKENS - tokenizer.num_special_tokens_to_add(pair=False)
    if budget <= 0:
        raise ValueError("Invalid tokenizer special token budget")
    if len(ids) > budget:
        head, tail = int(budget * .4), int(budget * .35)
        chosen = set(range(head)) | set(range(len(ids) - tail, len(ids)))
        # Prefix token counts locate clues even in a single very long paragraph.
        plain = segmented.replace("_", " ")
        for match in RISK.finditer(plain):
            start = len(tokenizer.encode(segmented[:match.start()], add_special_tokens=False))
            end = len(tokenizer.encode(segmented[:match.end()], add_special_tokens=False))
            for index in range(max(head, start - 8), min(len(ids), end + 12)):
                if len(chosen) < budget:
                    chosen.add(index)
        for index in range(head, len(ids) - tail):
            if len(chosen) >= budget:
                break
            chosen.add(index)
        ids = [ids[index] for index in sorted(chosen)]
    result = tokenizer.prepare_for_model(ids, add_special_tokens=True, return_attention_mask=True,
                                         return_token_type_ids=False)
    if len(result["input_ids"]) > MAX_TOKENS:
        raise ValueError("Tokenizer exceeded token budget")
    return result
