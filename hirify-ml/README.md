# Hirify ML: Job Content Moderation (bootstrap)

This is a **separate, opt-in ML service** for classifying Vietnamese job adverts.
It does not replace the backend's existing `SecurityTransformerScannerService`.
The Java backend is **not yet calling this service**, so the production workflow
and approval statuses remain unchanged.

## Scope of this first iteration

- HTTP endpoint: `POST /v1/moderation/jobs`
- Taxonomy: `SAFE`, `SUSPICIOUS`, `SCAM`
- Model approach: fine-tuning a pretrained Vietnamese Transformer (default
  `vinai/phobert-base-v2`; review checkpoint licence and preprocessing).
- Keep heuristics for script/XSS, suspicious file formats and prompt injection;
  ML classifies recruitment text only.
- A missing checkpoint returns HTTP 503. No fabricated confidence or SAFE result.
- No real-world model, dataset, or accuracy claim is included.

## Setup

From the repository root:

```bash
cd hirify-ml
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Data

Create an **appropriately licensed and annotated** CSV file with the
`text,label,split` schema described in [data/README.md](data/README.md).
Do not push private company/candidate information or datasets to the repository.

Training:

```bash
python train.py --data data/jobs-labelled.csv --output models/job-moderation-phobert
```

**Important:** PhoBERT requires suitable Vietnamese word segmentation for
best results. Review, normalize and segment input consistently in both training
and inference before reporting academic metrics. This bootstrap does not yet
implement that preprocessing pipeline.

## Inference API

```bash
export HIRIFY_ML_ENV=production
export HIRIFY_ML_API_KEY="set-a-long-internal-secret"
export HIRIFY_ML_MODEL_DIR=models/job-moderation-phobert
uvicorn app.main:app --host 127.0.0.1 --port 8091
```

```bash
curl -X POST http://127.0.0.1:8091/v1/moderation/jobs \
  -H "Content-Type: application/json" \
  -H "x-api-key: set-a-long-internal-secret" \
  -d '{"text":"Tuyển kỹ sư phần mềm tại Hà Nội."}'
```

For deployment, restrict access to a private network, use TLS when crossing
hosts, and set request timeouts in the eventual Java client. Never expose
this service directly to a browser or use its score as the sole reason for
automatically rejecting a legitimate job advert.

Run tests:

```bash
PYTHONPATH=. pytest -q
```

## Integration plan (next PR)

1. Add a Java `JobModerationGateway` with feature flag, timeout, strict
   response validation, and a fail-to-manual-review fallback.
2. Feed the same complete job text through heuristics and ML.
3. Persist assessment label, per-class scores, model version, timestamp and
   reviewer's final decision in a moderation audit table.
4. Route ML alerts to the existing Admin Jobs page without breaking
   `PENDING_APPROVAL` / `PUBLISHED` behavior.
5. Fix authorization bypass: the recruiter `publishJob()` path currently
   can set `PUBLISHED` without admin approval.
6. Check transactional rollback of `createJob()` and `updateJob()` when the
   scanner rejects content: saved/rejected audit state may be rolled back
   by the thrown exception. Prefer persisting review events in their own
   transaction or returning a domain result.
7. Add company verification with business registration evidence, recruiter
   relationship review, and administrator approval. A text "trust score"
   is **not** a verified company identity.

This separation deliberately prevents untrained ML from controlling real
recruitment decisions.
