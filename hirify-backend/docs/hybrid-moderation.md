# Experimental hybrid moderation (step 9.4A)

The local FastAPI v0.3.0 service from step 9.3 remains external, listening at
127.0.0.1:8001. No model weights or recruitment dataset are committed here.
The Java backend has a **separate** opt-in gateway, not a translation of its
scores into the old SAFE/SCAM classifier.

## Enable on the local machine

- Start the tested step 9.3 FastAPI server on loopback only.
- Run the additive SQL migration in db/migrations/20261128_add_job_moderation_assessments.sql
  against the existing PostgreSQL database if needed (back up first).
  Do **not** run the destructive dev schema against PostgreSQL.
- Set ML_HYBRID_ENABLED=true and ML_MODERATION_ENABLED=false in the local
  backend environment (run-local.sh sources .env.local).
- ML_HYBRID_BASE_URL defaults to http://127.0.0.1:8001.
  This version accepts only local HTTP loopback. The FastAPI service is not
  exposed to the browser. Read timeout defaults to 30s, connect timeout 2s.
- Restart Spring Boot. Authenticate as ADMIN in Swagger or use an admin JWT.

## Admin API (step 9.4A)

POST /api/v1/admin/moderation/jobs/{jobId}/hybrid
  Analyze the persisted title, description, requirements and benefits of a
  PENDING_APPROVAL job. No request body and no recruiter-supplied score.
  Returns COMPLETED or UNAVAILABLE, with an explicit manual-only policy.
  It can also return DISABLED when the feature flag is off. No status mutation.

GET /api/v1/admin/moderation/jobs/{jobId}/hybrid
  Return the newest assessment for the same exact model-input SHA-256.
  A changed input has no current result until reanalyzed. Old rows stay in
  the database for audit. NOT_ANALYZED / DISABLED are not SAFE labels.

The HTTP call happens between two short transactions. The second transaction
locks the job and checks its current status and input hash before storing the
result. Timeouts or invalid service responses save an UNAVAILABLE attempt,
without an invented score. A changed or no-longer-pending job is not given
the stale result. Results contain validated model metadata and rule hits, not
a fraud verdict. Timestamps are UTC. The conservative input limit is 20,000
Java characters; oversized text is unavailable, never silently truncated.

## Boundaries

- Step 9.4A is on-demand by an admin; automatic scheduling, list-level priority,
  the frontend and company verification R07/R08 are later steps.
- Enabling Hybrid bypasses the legacy PhoBERT gateway on submission; the
  existing independent security scanner and its rejection policy are
  unchanged. That scanner also contains spam keywords, which need a separate
  policy review before claiming all recruitment risk is human-only.
- Scores and priority policy remain unvalidated on independent Vietnamese
  ground truth. Never call a below-threshold result safe, or interpret the
  score as calibrated fraud probability.
- No auto-approve or auto-reject is added. Approval/rejection endpoints and
  authorization are unchanged.
- This development service is loopback only. For remote deployment implement
  authentication/TLS, capacity limits, and operational controls first.
