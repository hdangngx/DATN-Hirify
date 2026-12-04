# P3.5A — PhoBERT Training and Inference Readiness

Date: 2026-11-27 (Asia/Ho_Chi_Minh).
Branch: `feature/p35a-phobert-readiness`.
Requested reference: `a83f33d`. Fetch found newer `origin/main=ba24f70`; branch was
created from that latest main. No commit, push or merge performed.

## Result

**PASS: technical readiness checks. BLOCKED: official training / production model readiness.**
No unresolved test failure. No Gold Dataset was supplied or certified. No official training,
real-model accuracy/F1 claim, threshold calibration or production deployment occurred.

| Area | Status | Evidence |
|---|---|---|
| Actual PhoBERT config/tokenizer | PASS | Pinned upstream revision loaded; 258 position embeddings, padding ID 1 => 256 usable positions; fixture lengths 8 and 256 |
| Shared segmentation/preprocessing | PASS | Underthesea 8.3.0 runs natively on arm64; train/inference share encoder; dependency failure is explicit |
| Binary labels and risk adapter | PASS | SAFE=0, SCAM=1; ambiguous labels rejected; boundaries and configurable thresholds tested |
| Dataset admission | PASS | Schema, empty/malformed rows, language metadata + detector, split coverage, normalized duplicates and cross-split groups checked |
| CPU/MPS fixture | PASS | Finite forward/backward, local checkpoint round-trip and one Trainer optimizer step on both devices |
| Entire ML pytest suite | PASS | 47 passed in 4.59 s |
| Backend moderation gateway tests | PASS | 16 tests, 0 failures/errors/skips |
| Official training and calibration | BLOCKED | Reviewed Vietnamese Gold Dataset and evaluated checkpoint absent |
| Full 135M-model memory/throughput | BLOCKED / not measured | Tiny fixture is not evidence of full-model capacity; no official training run |

## Implementation and semantics

Model source is `vinai/phobert-base-v2` at revision
`af5ac018e26d84d362ff74d1ea2140f201c50845`. Only config/tokenizer were downloaded.
Actual config was inspected, not inferred from tokenizer's sentinel max length.
The 256 cap includes both special tokens; content budget is 254.

Normalization uses Unicode NFC and whitespace normalization. Segmentation uses
`underthesea==8.3.0`, `underthesea_core==1.0.5`, `python-crfsuite==0.9.11`,
`word_tokenize(format="text")`. These installed versions were exercised on M2.
This avoids a Java runtime/service and produces underscore-separated Vietnamese words.
PhoBERT authors recommend VnCoreNLP/RDRSegmenter; Underthesea is a tested operational
alternative, not identical to pretraining segmentation. Its downstream quality remains to
be evaluated on Gold Data. Dependency failure never silently bypasses segmentation.

Token slicing allocates 40% head, 35% tail, remainder to keyword contexts then body.
Selection is by token positions, deduplicated and in original order. It can omit context;
retention heuristics are not evidence of scam detection quality.

Dataset schema is `text,label,split,language,group_id`. SAFE/SCAM only, no SUSPICIOUS or
UNDETERMINED conversion. Each split requires both classes. Language must be explicitly vi
and pass deterministic langdetect (seed 42, top vi probability >= .8). Ambiguous/mixed/short
texts can be rejected. This automated gate cannot replace curator language/label review.
Group IDs require meaningful curator grouping; exact normalized text checks do not prove
absence of paraphrase leakage. Dataset files were neither edited nor annotated.

API stays `POST /v1/moderation/jobs`, x-api-key, fields label/confidence/scores/model_version.
For p=P(SCAM), SAFE if p<low, SUSPICIOUS if low<=p<high, SCAM if p>=high.
Threshold defaults .35/.75 are **unevaluated**, configurable through
HIRIFY_ML_SAFE_THRESHOLD and HIRIFY_ML_SCAM_THRESHOLD.
`scores={SAFE:1-p,SUSPICIOUS:0,SCAM:p}`; confidence is max(p,1-p), binary confidence,
not calibrated abstention confidence. Gateway accepts this payload and does not use
score argmax to overwrite the label. Contract regression includes actual header/body and
score/version propagation. Backend production code and moderation policy were not changed.

Inference requires a local binary checkpoint with matching preprocessing metadata and
`evaluated=true`; training writes `evaluated=false` pending human metric/threshold review.
Missing/invalid model or preprocessing/inference error yields 503 and gateway unavailable,
not a fabricated SAFE prediction. Existing 401 and validation behavior is preserved.
The metadata gate is an operational assertion, not cryptographic proof of evaluation.

## Measured hardware results

Host: Apple M2, 17,179,869,184 bytes RAM (16 GiB), macOS 26.2 arm64, Python 3.11.4.
Final environment: torch 2.8.0, transformers 4.57.1, accelerate 1.12.0, datasets 3.6.0,
NumPy 1.26.4, PyArrow 19.0.1, Underthesea 8.3.0.

Fixture: randomly initialized 1-layer RoBERTa, hidden size 48, intermediate size 64,
4 heads, real PhoBERT 64001-token vocabulary, 258 positional embeddings, binary head.
Two synthetic texts, padded to 256 tokens. No pretrained weights or research dataset used.

| Measurement | CPU | MPS |
|---|---:|---:|
| Forward/backward wall time, one measured pass | 0.0540 s | 0.4819 s |
| Finite loss and parameter gradients | PASS | PASS |
| Save/load/inference round-trip | PASS | PASS |
| Reversed-label checkpoint rejected | PASS | PASS |
| One synthetic Trainer step | PASS, 0.0267 s | PASS, 3.403 s |
| MPS allocated / driver bytes after forward/backward | n/a | 26,204,416 / 1,126,809,600 |

Times include cold-start effects and are not comparative benchmarks. Memory is a snapshot,
not a peak; Trainer memory was not separately profiled. Synthetic loss is intentionally not
reported as model quality. Temporary checkpoints and evaluation-gate fixtures are deleted.

Recommended initial future full-model settings: batch 1, gradient accumulation 8 (effective
batch 8), FP32, gradient checkpointing, dynamic padding, dataloader_pin_memory=false.
Batch 2 requires additional measured full-model headroom. Keep default MPS high-watermark;
do not disable allocation protection. CPU remains an explicit debugging option. The fixture
establishes working operators/Trainer, not a validated full-model batch-size envelope.

## Commands and encountered issues

Executed from repository root unless noted:

```bash
MPLCONFIGDIR=/tmp/p35a-mpl PYTHONPATH=hirify-ml /tmp/p35a-venv/bin/python -m pytest hirify-ml/tests -q
HF_HOME=/tmp/p35a-hf HF_HUB_OFFLINE=1 MPLCONFIGDIR=/tmp/p35a-mpl PYTHONPATH=hirify-ml /tmp/p35a-venv/bin/python hirify-ml/scripts/check_readiness.py --device cpu --trainer-step
HF_HOME=/tmp/p35a-hf HF_HUB_OFFLINE=1 PYTHONPATH=hirify-ml /tmp/p35a-venv/bin/python hirify-ml/scripts/check_readiness.py --device mps --trainer-step
# In hirify-backend:
mvn -q -Dtest=JobModerationGatewayTest test
```

The temporary venv inherited existing system packages; this was not a clean-machine install.
New dependencies were installed into that temporary venv, not into system Python.
Initial sandbox MPS check returned unavailable; host check confirmed MPS available and working.
Initial Java tests could not bind localhost; rerunning with host permissions passed.
Real round-trip exposed missing batch dimension in inference; fixed and retested successfully.
Latest PyArrow selected by loose dependencies conflicted with NumPy 1.26; pinned PyArrow 19.0.1.
Trainer import hung in the mixed host environment; explicitly selecting PyTorch-only imports
(USE_TF=0, USE_FLAX=0) resolved it. Both owned hung fixture processes were terminated.
No approval rejection remains. `git diff --check` passes.

## Files changed

- `hirify-ml/app/preprocessing.py` (new): shared segmentation, token slicing, config validation.
- `hirify-ml/app/dataset.py` (new): strict CSV validation and binary mapping.
- `hirify-ml/app/runtime.py` (new): explicit CPU/MPS selection.
- `hirify-ml/app/classifier.py`: evaluated local binary loading and risk adapter.
- `hirify-ml/train.py`: shared encoding, Gold gate, binary labels, device/memory settings and metadata.
- `hirify-ml/requirements.txt`: tested core versions and segmentation/language dependencies.
- `hirify-ml/scripts/check_readiness.py` (new): hardware and local-loading fixture checks.
- `hirify-ml/tests/test_readiness.py` (new): readiness regression cases.
- `hirify-ml/tests/test_dataset.py`: strict admission cases.
- `hirify-ml/tests/test_service.py`: retain API regression; remove obsolete 512/character-slicing assertions.
- `hirify-ml/README.md`: installation, data contract, training, serving and verification instructions.
- `hirify-backend/src/test/java/com/example/jobportal/service/JobModerationGatewayTest.java`: adapter/fallback regressions only.
- `docs/verification/P35A_REPORT.md` (new): this report.

Frontend, original datasets, database, stash and old worktrees were not modified.
Existing unrelated untracked files were left in place. No screenshots taken.

## Remaining blockers

1. Human-reviewed, licensed Vietnamese Gold Dataset with meaningful group IDs and independent splits.
2. Full pretrained model smoke/memory measurement before selecting production-scale training settings.
3. Held-out model evaluation, error analysis and validation-based threshold calibration.
4. Human checkpoint approval before enabling inference; clean-environment install verification remains advisable.

## Primary references

- [Pinned PhoBERT config](https://huggingface.co/vinai/phobert-base-v2/blob/af5ac018e26d84d362ff74d1ea2140f201c50845/config.json)
- [PhoBERT model card: 256 tokens and segmentation guidance](https://huggingface.co/vinai/phobert-base-v2)
- [Underthesea source and usage](https://github.com/undertheseanlp/underthesea)
- [Underthesea word_tokenize API](https://underthesea.readthedocs.io/en/latest/api.html)
- [langdetect reproducibility guidance](https://pypi.org/project/langdetect/)
