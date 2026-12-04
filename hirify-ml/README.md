# PhoBERT training and inference readiness (P3.5A)

This service is opt-in. No evaluated model or Vietnamese Gold Dataset is supplied.
Do not train on the research spreadsheets or convert SUSPICIOUS/UNDETERMINED to binary labels.
Backend moderation policy is unchanged; an unavailable model falls back to manual review.

## Installation (Apple Silicon, Python 3.11)

```bash
cd hirify-ml
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Core numerical/training packages are pinned, including PyArrow 19.0.1 for NumPy 1.26.4.
Use native arm64 Python on M2. CPU is the default; MPS is explicit and fails if unavailable.
Keep PyTorch's default MPS memory watermark; do not disable the allocation limit or silently
allow CPU fallback. Segmentation uses CPU on either device.

## Shared preprocessing

`app/preprocessing.py` performs NFC/whitespace normalization, then
`underthesea==8.3.0` word segmentation (`word_tokenize(..., format="text")`).
Multi-syllable words use underscores. This is a documented, locally tested macOS alternative
to the RDRSegmenter used by PhoBERT's authors, not a claim of identical segmentation.
It needs no Java service. Missing/broken/wrong-version segmentation raises an error;
inference returns 503 rather than silently using unsegmented text.

Both training and inference call the same `encode_text` function. Token IDs, not character
counts, determine the budget. Short text is retained; blank text is rejected. Long text reserves
40% for the head, 35% for the tail and the remainder for contexts around risk keywords,
then fills any remainder from the body. Positions are deduplicated and kept in source order.
This heuristic can still omit relevant context and needs evaluation on Gold Data.

Model: `vinai/phobert-base-v2`, revision `af5ac018e26d84d362ff74d1ea2140f201c50845`.
The actual config has `max_position_embeddings=258`, `pad_token_id=1`:
RoBERTa supports 256 input positions, including BOS/EOS (254 content tokens).
The tokenizer's huge sentinel `model_max_length` is not a usable model limit.

## Dataset admission and training

A separately curated UTF-8 CSV must have `text,label,split,language,group_id`:

- Exact labels SAFE and SCAM map to 0 and 1; no automatic relabeling.
- Splits train, validation and test must each contain both classes.
- `language=vi` plus deterministic `langdetect==1.0.9`, seed 42, top Vietnamese probability >= .8.
  This is a conservative sanity check, not proof of language or annotation quality. Short,
  mixed-language or ambiguous text may be rejected and needs curator review.
- Nonempty text/group IDs; no malformed rows or normalized case-insensitive duplicate text.
- No group may cross splits. Curators must group the same employer/campaign/template and
  near-duplicate sources together; exact duplicate checks cannot discover every paraphrase.
- Dataset ownership/licensing, human adjudication and provenance must be reviewed separately.

Validation runs before model download or training. Only after Gold Data exists:

```bash
python train.py --data /path/to/reviewed-gold.csv --gold-reviewed \
  --device mps --batch-size 1 --gradient-accumulation 8 \
  --output models/job-moderation-phobert
```

The explicit flag confirms human review; it does not create or certify a Gold Dataset.
Start with batch 1, accumulation 8 (effective batch 8), FP32, dynamic padding,
gradient checkpointing and pinned memory off. Batch 2 is a later measurement candidate.
The tiny smoke fixture passing on M2 does not establish full-model training memory capacity.
Do not infer full PhoBERT throughput from fixture timings. CPU is suitable for debugging.

Training selects checkpoints using validation macro F1; test is used only for final reporting.
Training writes `evaluation.json` and `readiness.json` with `evaluated=false`.
An authorized human must review held-out results and threshold calibration before marking
that artifact evaluated. Preserve the matching preprocessing version. No production checkpoint
has passed this gate in P3.5A.

## Inference and wire semantics

```bash
export HIRIFY_ML_ENV=production
export HIRIFY_ML_API_KEY='your-internal-key'
export HIRIFY_ML_MODEL_DIR=models/job-moderation-phobert
export HIRIFY_ML_DEVICE=cpu  # or mps
export HIRIFY_ML_SAFE_THRESHOLD=0.35
export HIRIFY_ML_SCAM_THRESHOLD=0.75
uvicorn app.main:app --host 127.0.0.1 --port 8091
```

`POST /v1/moderation/jobs`, JSON `{"text":"..."}`, header `x-api-key`.
Loading is local-only; no downloads during requests. Binary label order must be SAFE=0, SCAM=1.
Restart the process after changing checkpoint/device (loader is cached).
`/health` only indicates configuration, not a successful model readiness probe.

Let p be binary P(SCAM): p < low => SAFE; low <= p < high => SUSPICIOUS; p >= high => SCAM.
Thresholds must satisfy 0 < low < high < 1. Defaults .35/.75 are **unevaluated placeholders**.
Response preserves `label`, `confidence`, `scores`, `model_version` for Spring Boot:
`scores={SAFE:1-p,SUSPICIOUS:0,SCAM:p}` and `confidence=max(p,1-p)`.
Confidence is binary model confidence, not the probability of the abstention label and not
calibrated certainty. SUSPICIOUS is a review band, never a learned class. The gateway accepts
this shape without deriving a label from argmax. No moderation feature flag or rejection
policy is changed. Missing/unevaluated/invalid checkpoint, invalid thresholds or failed
preprocessing/inference returns 503; authentication remains 401 and invalid inputs 422.

## Verification

```bash
PYTHONPATH=. pytest -q
# First execution downloads ONLY pinned tokenizer/config; no pretrained weights.
PYTHONPATH=. python scripts/check_readiness.py --device cpu --trainer-step
PYTHONPATH=. python scripts/check_readiness.py --device mps --trainer-step
cd ../hirify-backend
mvn -q -Dtest=JobModerationGatewayTest test
```

The hardware script uses a random one-layer 48-hidden-unit RoBERTa fixture with the real
PhoBERT vocabulary/tokenizer/position configuration; it checks finite forward/backward,
local save/load/inference and reversed-label rejection. `--trainer-step` additionally runs
one synthetic optimizer step with gradient accumulation and checkpointing. Its temporary `evaluated=true`
metadata exists only to test the loader and is deleted with the fixture. It produces no
persistent trained model, quality metric or research result.
MPS and localhost HTTP tests require a host context with GPU/network permissions.
See [P35A report](../docs/verification/P35A_REPORT.md) for measured results and limitations.

Sources: [PhoBERT model and segmentation guidance](https://huggingface.co/vinai/phobert-base-v2),
[pinned config](https://huggingface.co/vinai/phobert-base-v2/blob/af5ac018e26d84d362ff74d1ea2140f201c50845/config.json),
[Underthesea](https://github.com/undertheseanlp/underthesea),
[langdetect](https://pypi.org/project/langdetect/).
