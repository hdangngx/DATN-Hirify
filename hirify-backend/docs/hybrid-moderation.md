# Experimental hybrid moderation (steps 9.4–9.5)

The local FastAPI v0.3.0 service from step 9.3 remains external, listening at
127.0.0.1:8001. No model weights or recruitment dataset are committed here.
The Java backend has a **separate** opt-in gateway, not a translation of its
scores into the old SAFE/SCAM classifier.

## Enable on the local machine

- Start the tested step 9.3 FastAPI server on loopback only.
- Run the additive SQL migration in db/migrations/20261128_add_job_moderation_assessments.sql
  against a backed-up test PostgreSQL database if needed. For step 9.5 also run
  db/migrations/20261128_add_hybrid_moderation_tasks.sql only on jobportal_ml_test.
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
  In manual mode returns COMPLETED or UNAVAILABLE, with an explicit manual-only policy.
  In automatic mode enqueues/coalesces a request and returns the current view; poll GET.
  It can also return DISABLED when the feature flag is off. No status mutation.

GET /api/v1/admin/moderation/jobs/{jobId}/hybrid
  Return the newest assessment for the same exact model-input SHA-256.
  Results must match both current input and pipeline policy version.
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

- Step 9.5 adds a PostgreSQL queue for create/edit/reopen and Admin requests.
  The frontend, list-level queue API and company verification R07/R08 are later steps.
- Enabling Hybrid bypasses the legacy PhoBERT gateway on submission; the
  job-specific scanner still rejects technical threats. Recruitment/spam cues
  go to manual review in Hybrid mode. CV/chat scanContent behavior is unchanged.
- Scores and priority policy remain unvalidated on independent Vietnamese
  ground truth. Never call a below-threshold result safe, or interpret the
  score as calibrated fraud probability.
- No auto-approve or auto-reject is added. Approval/rejection endpoints and
  authorization are unchanged.
- This development service is loopback only. For remote deployment implement
  authentication/TLS, capacity limits, and operational controls first.

## Verified PostgreSQL integration (step 9.4B)

See [the integration report](../../docs/verification/ML_HYBRID_INTEGRATION_REPORT.md)
for the executed local checks and limitations. Use a restored, migrated
`jobportal_ml_test` database for verification; do not migrate the primary database
as part of this workflow.

```bash
# From the repository root; use the PostgreSQL role verified on your machine.
POSTGRES_USER=your_local_role JAVA_HOME=/path/to/java17 bash hirify-backend/run-hybrid-postgres-test.sh

# Opt-in real HTTP / PostgreSQL / FastAPI tests (FastAPI must be on port 8001).
HIRIFY_LIVE_HYBRID_TEST=true HIRIFY_TEST_DB_USER=your_local_role \
  JAVA_HOME=/path/to/java17 mvn -f hirify-backend/pom.xml \
  -Dtest=HybridModerationPostgresIntegrationTest test
```

Supply `POSTGRES_PASSWORD` for the launcher or `HIRIFY_TEST_DB_PASSWORD` for the
live tests if required by local PostgreSQL authentication. Do not commit either.
The launcher uses loopback port 8082, disables SQL initialization, validates the
schema without updating it, and does not source `.env.local`. If `JWT_SECRET` is
not supplied, it generates a fresh ephemeral secret. The live tests retain
synthetic fixtures in the test database for audit and never initialize its schema.
Ordinary `mvn test` retains existing H2 coverage and skips the opt-in live suite.

## Automatic queue (step 9.5)

Read the [automation report](../../docs/verification/ML_HYBRID_AUTOMATION_REPORT.md)
for the architecture, API fields, executed tests and known limits.
Set `ML_HYBRID_ENABLED=true` and `ML_HYBRID_AUTOMATIC_ENABLED=true` after applying
both additive migrations to the test database. The local test launcher now enables
automatic mode by default; use `ML_HYBRID_AUTOMATIC_ENABLED=false` to run the old
manual-only mode. It never initializes PostgreSQL with schema.sql.

Automatic mode adds `automation` to the existing per-job GET/POST response.
POST keeps HTTP 200 and the existing envelope but is asynchronous: it coalesces an
active request or starts a new bounded cycle for a terminal task. Poll GET for
PENDING / PROCESSING / RETRY_PENDING until COMPLETED / FAILED / STALE. An absent
assessment is not a safe verdict, and manual Admin actions remain available.
Deploy backend nodes with consistent mode and policy settings.

Default worker concurrency is one per JVM, poll interval 1000ms, maximum attempts
three, exponential retry base 10s and lease 120s. Configure these using
`ML_HYBRID_CONCURRENCY`, `ML_HYBRID_POLL_MS`, `ML_HYBRID_MAX_ATTEMPTS`,
`ML_HYBRID_RETRY_BASE_SECONDS`, `ML_HYBRID_LEASE_SECONDS`. A claim token fences
late completion after lease recovery; the remote HTTP inference is at-least-once.
No Redis or Kafka is needed. Existing pre-migration assessments retain audit
history with policy `legacy` and are not silently treated as current-policy output.

```bash
HIRIFY_LIVE_AUTOMATION_TEST=true HIRIFY_LIVE_HYBRID_TEST=true \
  HIRIFY_TEST_DB_USER=your_local_role JAVA_HOME=/path/to/java17 \
  mvn -f hirify-backend/pom.xml test
```
