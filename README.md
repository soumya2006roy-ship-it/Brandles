# BrandLens

> Keep campaign content aligned with approved brand evidence, catch cross-channel conflicts, and leave final decisions to people.

BrandLens is a brand governance workspace for checking campaign content against approved sources and across channels. It explains findings with evidence and records human review. The Hindi checker and Instagram/LinkedIn-style previews are simple rule-based prototypes; they are not live translation or platform-rendering services. The product proposal in [`docs/brandlens-proposal.md`](docs/brandlens-proposal.md) is the source of truth.

**Screenshot:** [Brand Health workspace](verification/screenshots/01-brand-health-desktop.png) — verification capture with seeded demo data.

**Live site:** [brandlesv1.netlify.app](https://brandlesv1.netlify.app/)

## Tech stack

- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS
- **API and worker:** Python, FastAPI, SQLAlchemy, Alembic
- **Data and jobs:** PostgreSQL with pgvector, Redis
- **Local services:** Docker Compose; Mailpit for local email. Resend is an optional production email provider.
- **Validation:** Zod in the web app and Pydantic in the API

## Run locally

Requirements: Git, Node.js 20.9 or newer (npm 10+), Python 3.12 or newer, and Docker Desktop with Docker Compose. Docker Desktop must be started and its engine ready. You need internet access the first time to install packages and download container images. The local development stack stores uploads in a private Docker volume; it does not require an S3 account or an AI provider key. Default ports that must be free are 3000 (web), 8000 (API), 5432 (PostgreSQL), 6379 (Redis), 8025 (Mailpit inbox), and 1025 (local SMTP). Compose publishes development ports on `127.0.0.1` only. Use a configured reverse proxy if another device needs access.

On Windows, make sure Docker Desktop is running and `docker info` succeeds in PowerShell before launching. If `docker` is installed only in Docker Desktop's per-user folder, `start.bat` checks that location automatically. From the repository root:

```text
Windows:  start.bat
macOS/Linux: bash start.sh
Any OS:  npm run dev:all
```

First run creates `.env` from `.env.example`, generates local signing and platform administrator secrets, copies it to `api/.env` when needed, installs npm/Python dependencies when absent or changed, starts PostgreSQL with pgvector, Redis and Mailpit, waits for database and Redis health, applies Alembic migrations and creates the first local platform administrator only if none exists. In the Windows/native launcher, uploads are stored privately under `api/private-uploads`; Docker Compose runs that directory in a private volume. Production can use an S3-compatible storage service. The admin password is not printed; find it in `.env` and change it after signing in. Existing `.env` files are preserved. Account signup does not require email verification for this hackathon build. Mailpit at `http://localhost:8025` remains available for configured password-reset and product notifications. The public contact form stays unavailable until a real Resend API key and sender settings are configured. Direct `docker compose` use requires a populated `.env` with a strong `APP_SECRET_KEY`; the launcher generates this setting on first run.

The launcher starts API, background worker and web app as separate processes; Windows opens a named log window for each. Logs are written to `logs/`. It checks the API `/health` endpoint and web home page before opening `http://localhost:3000/`. Docker, Node/npm, or Python prerequisite failures print install guidance and stop. Use `start.bat prod` for a fresh Next production build and Uvicorn without reload. The older `start-brandlens.bat` delegates to `start.bat`.

If Windows reports that it cannot connect to `//./pipe/docker_engine`, Docker Desktop's engine is not running or ready. Open Docker Desktop, wait for its status to show that the engine is running, then confirm `docker info` succeeds in a terminal and retry `start.bat`. If Docker Desktop is open but the command is missing, close and reopen the terminal or add Docker Desktop's `resources\bin` folder to PATH; the Windows start, stop and reset scripts also check its standard per-user install location. The launcher reports Docker failures clearly and does not start a web-only fallback. `stop.bat containers` stops the local database, Redis and Mailpit containers.

If the launcher reports a port conflict, stop the program using that port or choose other free host ports in `.env`: set `POSTGRES_PORT` and match the port in `DATABASE_URL`; set `REDIS_PORT` and match `REDIS_URL`; set `MAILPIT_UI_PORT` for the inbox page; and set `MAILPIT_SMTP_PORT` and match `SMTP_PORT`. The launcher checks all configured ports. Ports between services inside Compose stay unchanged.

`npm run build` removes only the generated `.next-brandlens-build` directory before compiling. This makes repeat builds work in the OneDrive checkout used for verification. If Windows or OneDrive still reports a file lock, close editors or preview processes holding generated files and retry; never delete `.env`, uploads or Docker volumes as a build workaround. `start.bat prod` runs this production build before starting the standalone web server.

Stop application processes with `stop.bat` (Windows) or `bash stop.sh` (macOS/Linux). Add `containers` on Windows or `--containers` on macOS/Linux to also stop the local database, Redis and Mailpit containers. To erase local development volumes, uploaded files and build/log output, run `reset-dev.bat` and type `RESET BRANDLENS DEV DATA`; it preserves `.env` and installed dependencies. The Node `npm run dev:all` command routes to the same full launcher on every platform.

For a marketing-only frontend, `npm run dev` is available intentionally; account and organisation features require the API and data services. To run the API manually on Windows, create and activate a venv, install requirements, copy `.env.example` to `api/.env`, then run Alembic and Uvicorn:

```powershell
py -3.12 -m venv api/.venv
api/.venv/Scripts/Activate.ps1
pip install -r api/requirements.txt
Copy-Item .env.example api/.env
Set-Location api
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

The API docs are available at `http://localhost:8000/docs`. Signup and invite routes are `/signup`, `/org/create`, and `/join`; logged-out access to product pages redirects to `/login`. The frontend uses a same-origin `/api/product/*` proxy whose server-side destination is configured through `BRANDLENS_BACKEND_URL`. `npm run api:types` exports the FastAPI OpenAPI schema and regenerates TypeScript API types; run it from a shell where the Python environment is active.

### Platform administrator

For a clean local database, the launcher reads `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` from `.env`, creates a development administrator if no platform administrator exists, and records the action. Change its generated password after signing in. Platform administrator status in a deployed environment should be granted only by a trusted operator with production database access. Create the account through the deployed signup page, then promote it from a trusted operator environment connected to the production database. Never put admin passwords or database URLs in this README, source control, or screenshots. To promote an existing account, run:

```powershell
Set-Location api
python -m app.cli promote-platform-admin person@example.com
```

The same CLI supports `revoke-platform-admin`. The verification dashboard is at `/app/admin/verifications` after logging in as that account. The backend checks the database role on every request; an email address or client-side setting cannot grant administrator access.

## Admin Login

For a new local database, the admin email is read from `BOOTSTRAP_ADMIN_EMAIL` in `.env` (the starter value is `admin@example.com`). The full-stack launcher generates a private random value for `BOOTSTRAP_ADMIN_PASSWORD` and writes it only to the local `.env`; use that value to sign in, then change the password through the account password-reset flow. `.env.example` intentionally contains a placeholder rather than a shared demo password, and `.env` is ignored by Git. There are no shared hosted admin credentials: create your own account through signup and have a trusted operator grant Platform Admin access to that account against the production database. Existing Platform Admin accounts are not overwritten if local bootstrap variables later change.

For local setup, copy `.env.example` to `.env` and run `start.bat` on Windows or `bash start.sh` on macOS/Linux. The launcher generates local secrets and the first admin password on first run; retrieve the password from `.env`. Never commit or send that file.

## Environment variables

`.env.example` lists every supported setting. Copy it to `.env.local` for Next.js and to `api/.env` for direct API runs. Docker Compose reads `.env` at the repository root (copy `.env.example` there when using Compose). Never commit real keys. `APP_SECRET_KEY`, Resend, storage credentials, and the canonical site URL must be configured for deployment.

| Variable group | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL`, `BRANDLENS_BACKEND_URL`, `FRONTEND_ORIGIN` | Canonical metadata origin and private Next-to-FastAPI routing |
| `APP_ENV`, `APP_SECRET_KEY`, `SESSION_*` | Runtime mode, signing secret, and secure session cookie settings |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Local first-run platform administrator; the launcher generates a random password only when it creates a new `.env` |
| `DATABASE_URL`, `REDIS_URL`, `TRUSTED_PROXY_CIDRS` | PostgreSQL/pgvector, shared API/contact rate limits and job queue, and explicitly trusted API reverse-proxy peers (comma-separated CIDRs; configure only when the ingress sanitizes forwarded IP headers) |
| `EMAIL_PROVIDER`, `RESEND_*`, `SMTP_*` | Password-reset, invite, workspace notification, and contact messages; use SMTP/Mailpit locally or Resend for deployment |
| `CONTACT_*` | Marketing contact form sender, team recipient, and reply-to |
| `FILE_STORAGE_DRIVER`, `LOCAL_STORAGE_PATH`, `S3_*` | Private file storage configuration for approved sources and campaign assets; local Compose uses the private upload volume |
| `MALWARE_SCANNER_HOST`, `MALWARE_SCANNER_PORT`, `MALWARE_SCAN_TIMEOUT_SECONDS` | Optional ClamAV-compatible INSTREAM scanner. Unset means uploads are marked unscanned; a configured but unavailable scanner rejects the upload. |
| `ALLOW_WORKSPACE_LLM`, `LLM_*`, `EMBEDDING_*` | External model provider settings; no live LLM or semantic embedding adapter is enabled, while source text extraction and local lexical vectors run without external providers |
| `SCAN_MAX_ASSETS`, `SCAN_MAX_CLAIMS`, `SCAN_TIMEOUT_SECONDS` | Per-scan asset, judgement-candidate and elapsed-time limits; one active scan per organisation |
| `OCR_PROVIDER`, `TESSERACT_COMMAND`, `TESSERACT_TIMEOUT_SECONDS` | Optional image OCR interface. Docker includes Tesseract; OCR stays off unless `OCR_PROVIDER=tesseract`. |
| `VERIFICATION_TOKEN_TTL_MINUTES`, `PASSWORD_RESET_TTL_MINUTES` | One-time account token expiry |

The workspace AI setting defaults off, and live provider adapters are absent. Do not add secrets to any `NEXT_PUBLIC_` variable.

## Implemented scope and assumptions

- The supplied product task includes architecture and data-model direction, approved-source and rules workflows, campaign scans, campaign comparison, findings and reviewer decisions.
- Users can register and sign in immediately without email verification, reset passwords by email or by answering the recovery question set at signup, and view/revoke their sessions. Recovery answers are normalized and Argon2-hashed; attempts are rate limited, and a successful recovery revokes active sessions. Recovery questions are a hackathon convenience and may be guessable; choose an answer that is not publicly known. Existing accounts created before recovery questions were added can continue using email reset. Organisations start in `pending_verification`; a platform administrator must approve them before workspace management and invites are available. Email verification is intentionally disabled for this hackathon build.
- Approved-source upload and review, version history, page/location passages, search, highlighting, and structured rules are available in Phase 2. Passages receive deterministic local hashed lexical vectors; they are not semantic model embeddings. Admins approve each source version, and rules cite passages from approved sources.
- Phase 3 provides campaign setup and versioned text, PDF, DOCX, PNG, JPEG, and WebP assets. Upload type is sniffed from content, image metadata is stripped, PDF/DOCX text is extracted, optional Tesseract OCR and ClamAV scanning are configurable, and asset updates invalidate prior scans. Perceptual logo comparison is a difference-hash prototype against Admin-approved logo files.
- Phase 4 provides queued, cancellable and resumable campaign scans with asset/rule snapshots, progress and per-organisation limits. Deterministic exact checks cover offer validity/discounts, banned and required phrases, logo version, channel limits, and language-scoped rules. The judgement interface uses top-five deterministic lexical-hash retrieval, strict validated JSON, evidence citation checks, confidence caps, and human-verification fallback. Model/prompt, retrieved passage IDs and latency are recorded without secrets. Campaign facts are normalized where possible and compared across assets; conflicts and unsupported facts remain review prompts. These checks are prototypes; no live LLM or semantic embedding provider is included.
- Phase 5 provides filtered and grouped findings, evidence and suggested-text comparison, creator edits as new asset versions, reasoned dismissal, clarification requests, and rescans. Reviewer submissions are idempotent and bind to exact asset versions and the current scan/rule snapshot; reviewers cannot review their own submissions. Approval, rejection, request-changes history, in-app notifications and email notices are recorded. Campaign status is set by the API. The workflow does not publish to platforms or certify legal or regulatory compliance.
- Phase 6 adds an expandable Evidence Map with source passage/page/version, expiry warnings for referenced offers, and Admin-only feedback suggestions after repeated creator decisions. Accepting a guideline suggestion records an Admin decision and never edits a rule. Brand Twin is an extractive assistant limited to effective approved passages; it cites each excerpt and refuses unmatched questions. Hindi exact checks and lexical retrieval are a limited-accuracy prototype. Instagram/LinkedIn-style previews use rule-based truncation and hashtag/link counts; they do not reflect live platform rendering or post content.
- Phase 7 adds a server-data dashboard, campaign and finding views, review queue, sources/rules, team and invite management, notification/AI settings, platform verification and append-only audit history. Dashboard and finding APIs are tenant-scoped and list endpoints provide bounded filters and pagination.
- Campaign Health adds tenant-scoped organisation summary/detail endpoints and a workspace page with status counts, search/filter/pagination, per-campaign scores, check details, and recommendations. Its transparent readiness prototype uses only campaign date windows, current channel assets, scan state, unresolved finding severity, and update freshness. The repository has no budget, audience, reach, click, or conversion fields, so the feature does not claim to measure spending or campaign performance. Thresholds live in `api/app/campaigns/health_config.py`.
- Brand Health Analytics aggregates persisted scans, findings, review decisions, resolution events, and current campaign assets into a filterable dashboard with compliance trend, top violations, review turnaround, recurring-rule signals, campaign comparison, and CSV export. Scores and rule-confusion thresholds are documented heuristics, not legal assurance or marketing-performance measurements. Demo data is isolated under an explicitly labelled workspace and can be generated with `api/.venv/Scripts/python.exe api/scripts/seed_brand_health.py --email your-account@example.com --confirm-demo-data`; it refuses production mode and does not create duplicate records on repeat runs. The chart is a native SVG, so no chart dependency is required.
- Visual Compliance adds a campaign-image upload page and scan checks for dominant palette (CIEDE2000 against approved colours), existing difference-hash logo matches, and OCR-backed required disclaimers when Tesseract is configured. Typography and OCR-dependent results without OCR are explicitly `not_verifiable`; image-level boxes are approximate heuristics. Admins configure approved colours, current/deprecated logo versions, and required disclaimer text as evidence-linked rules. Set `VISUAL_CONFIDENCE_THRESHOLD` to control when low-confidence signals need human review. Generate the synthetic test posters with `api/.venv/Scripts/python.exe api/scripts/generate_visual_fixtures.py`. See `docs/api.md` for endpoints and known accuracy limitations.
- The workspace login and navigation, campaign creation/list screen, and Campaign Health surface support English, Hindi, and Marathi dictionaries. Selection is stored in browser local storage and sent in `Accept-Language`; Campaign Health API messages follow that header. Other existing workspace screens and most API validation messages still contain English copy. This is partial UI localization, not a claim that every screen is translated.
- Phase 8 adds strict request models, same-origin and Fetch Metadata checks for browser mutations, response security headers, scoped access to private signed downloads, Redis-backed rate limits with `Retry-After`, prompt-injection instructions for untrusted model inputs, append-only audit protection, workspace export/deletion, and configurable scan/finding history retention. The worker purges expired scan history hourly. Workspace deletion removes uploaded objects and operational records but retains minimal append-only audit history and the user account. Export is JSON with uploaded originals and is limited to 100 MB total files. Deployments must provide TLS, private networking, Redis, strong environment secrets and correctly configured trusted proxies.
- Invitation codes are stored as hashes, are scoped to one organisation and role, and have expiry/use limits. Accepted invitations create memberships. Platform administrators are assigned with the trusted CLI, not by self-service registration.
- The compose stack is the default full local environment. Docker is required for that path. If Docker is unavailable, marketing-only `npm run dev` remains available; API tests run with SQLite and do not require Docker.
- `NEXT_PUBLIC_SITE_URL` should be set to the real HTTPS domain before deployment. Resend requires an API key and verified sender. Production API sessions require a strong random `APP_SECRET_KEY`, a TLS endpoint, and `SESSION_COOKIE_SECURE=true`.
- The marketing Privacy and Security pages describe implemented repository controls and deployment requirements. They are not a compliance or security certification.

The contact form allows five submissions per hour per trusted `X-Real-IP`. Production requires `REDIS_URL`; counters are atomic and shared across web replicas, and the route returns 503 if Redis is not configured or available. The reverse proxy must overwrite `X-Real-IP`; the route intentionally ignores client-supplied `X-Forwarded-For`. Local development falls back to a bounded in-process counter when Redis is unavailable.

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
npm run simulate:health
api\.venv\Scripts\python.exe -m pytest -q
api\.venv\Scripts\python.exe api\scripts\run_evals.py
```

`npm run simulate:health` runs 15 non-persistent synthetic campaigns across three simulated organisations and prints score/status recommendations. It checks only data that BrandLens stores; budget overspend and low-engagement cases cannot be simulated as health findings because those metrics are not in the campaign schema.

The GitHub Actions workflow runs frontend lint/typecheck/unit tests/build, API tests, labelled evaluations, Playwright/axe, Lighthouse, npm/Python audits, Gitleaks and a PostgreSQL migration/audit-trigger integration check. API unit tests use isolated in-memory SQLite and a fake email sender; the CI PostgreSQL service runs the integration test against a clean migrated database. The local test command skips that integration check unless `TEST_DATABASE_URL` points to a migrated PostgreSQL database. The evaluation script reports exact-type precision/recall, citation validity and false-breach rate. To evaluate a real model, implement an approved provider adapter behind `LLMClient`, set deployment `LLM_*` values, enable `ALLOW_WORKSPACE_LLM`, and explicitly enable processing for a test organisation. No live provider adapter is included. Run `npm run start` after a successful build to inspect the production server.

CI also runs npm and Python dependency audits and Gitleaks secret scanning. GitHub organisation repositories may need to configure `GITLEAKS_LICENSE` as a repository or organisation secret for the Gitleaks action. API logs are JSON records with request IDs. `/health` is a process liveness endpoint, `/ready` checks PostgreSQL and Redis, and `/metrics` exposes process-local counters for requests, errors, jobs, LLM calls/cost/latency. LLM cost remains zero until a provider adapter reports usage; metrics are per process and are not a durable or shared monitoring system. Sentry-compatible error reporting is opt-in via `SENTRY_DSN`. Rate-limit counters are shared through Redis in production, with bounded expiry windows and `Retry-After` hints. Repeated login failures add progressive delays up to one minute; a successful login clears that delay. The API only uses forwarded client addresses when the direct peer matches `TRUSTED_PROXY_CIDRS`; configure the ingress to replace untrusted forwarded headers before setting this value.

## Deployment

### Netlify (web application)

The repository includes `netlify.toml` so Netlify uses the same Next.js production build directory as `next.config.ts` (`.next-brandlens-build`). Import this GitHub repository into Netlify, use the repository root as the base directory, and keep the build command and publish directory from `netlify.toml`. Do not set the publish directory to `.next`; that directory is not created by this project. Configure `NEXT_PUBLIC_SITE_URL` and `BRANDLENS_BACKEND_URL` in Netlify's environment variables, then deploy again. The web frontend alone is not the full product: the API, worker, PostgreSQL/pgvector, Redis and private object storage must also be deployed and configured. See the production stack below.

Production images are defined by `Dockerfile.web` and `api/Dockerfile`; `compose.production.yaml` runs a one-shot migration release service, API, worker and web. Provision managed PostgreSQL with pgvector, Redis and private S3-compatible storage; provide all required production variables from `.env.example` through the deployment secret manager. The production Compose file expects a TLS reverse proxy/edge and managed stateful services; it does not include a production database, Redis or object-store service. Run the migration service before deployment and retain the previous image plus a verified database backup for rollback. Set the trusted platform administrator with the CLI through a controlled operator process. Configure Resend sender verification, strong secrets, HTTPS and secure cookies. Keep the API and database private, and use shared rate limiting for the public contact route across instances.

## Requirements map

| # | Requirement | Implementation |
| ---: | --- | --- |
| 1 | Custom 404 | `app/not-found.tsx` |
| 2 | Favicon, touch/app/maskable icons and manifest | `app/favicon.ico`, `app/icon.svg`, `public/apple-touch-icon.png`, `public/icon-192.png`, `public/icon-512.png`, `public/maskable-icon-512.png`, `app/manifest.ts` |
| 3 | Loading skeletons and empty states | `app/app/page.tsx`, product loading states, campaign/source/review lists |
| 4 | Toast notifications | `app/ui.tsx`, `app/contact/contact-form.tsx` |
| 5 | Reduced-motion support | `app/globals.css` (`prefers-reduced-motion`) |
| 6 | Per-page 1200×630 social images | `app/opengraph-image.tsx`, `app/(marketing)/[slug]/opengraph-image.tsx`, `app/(marketing)/features/opengraph-image.tsx`, `app/og-image.tsx` |
| 7 | Typed, consent-gated tracking events | `app/track.ts`, `app/privacy-consent.tsx`, `app/ui.tsx`, `app/(marketing)/page.tsx`, `app/contact/contact-form.tsx` |
| 8 | Cookie banner and preferences | `app/privacy-consent.tsx`, `app/consent.ts`, `app/ui.tsx`, `app/globals.css` |
| 9 | CSP and security headers | `proxy.ts`, `next.config.ts` |
| 10 | Validated, rate-limited contact email workflow | `app/api/contact/route.ts`, `app/contact/contact-form.tsx`, `.env.example` |
| 11 | Unique titles/descriptions and title template | `app/layout.tsx`, `app/(marketing)/[slug]/page.tsx`, `app/(marketing)/features/page.tsx` |
| 12 | Open Graph and Twitter metadata | `app/layout.tsx`, marketing metadata files, generated social image files in #6 |
| 13 | Sitemap | `app/sitemap.ts` |
| 14 | Robots rules | `app/robots.ts` |
| 15 | Canonical tags and environment-based metadata base | `app/layout.tsx`, `site.config.ts`, `.env.example` |
| 16 | Organization, WebSite, SoftwareApplication, FAQPage and ContactPage JSON-LD | `app/structured-data.tsx`, marketing route components, `site.config.ts` |
| 17 | Breadcrumb navigation and BreadcrumbList JSON-LD | `app/ui.tsx`, `app/structured-data.tsx`, marketing route components |
| 18 | Related reading and contextual links | `app/ui.tsx`, `site.config.ts`, marketing route components |
| 19 | AVIF/WebP image optimisation with `next/image` | `next.config.ts`, `app/ui.tsx` |
| 20 | Lazy-loaded campaign graph | `app/lazy-graph.tsx`, `app/graph.tsx` |
| 21 | Display and sans fonts through `next/font` | `app/layout.tsx` |
| P1 | Authentication, verification, reset, and sessions | `api/app/auth/router.py`, `api/app/auth/dependencies.py`, `app/auth/auth-form.tsx`, account routes under `app/` |
| P1 | Organisations, memberships, roles, invites, and verification | `api/app/orgs/router.py`, `api/app/orgs/settings_router.py`, `api/app/db/models.py`, `app/app/organisations/`, `app/app/invite/`, `app/app/admin/verifications/` |
| P1 | Tenant-aware product schema and migration | `api/app/db/models.py`, `api/alembic/versions/0001_initial.py` |
| P1 | Storage/AI boundaries, API proxy, and local service stack | `api/app/storage/`, `api/app/ai/`, `app/api/product/[...path]/route.ts`, `docker-compose.yml` |
| P1 | Generated OpenAPI TypeScript contracts | `api/openapi.json`, `api/scripts/export_openapi.py`, `app/lib/api-schema.d.ts`, `app/lib/api-client.ts` |
| P2 | Approved-source upload, parsing, chunking, versioning and approvals | `api/app/sources/documents.py`, `api/app/sources/router.py`, `api/app/db/models.py`, `api/alembic/versions/0002_approved_sources_and_rules.py` |
| P2 | Searchable source library, passage viewer and highlights | `app/app/organisations/sources/`, `app/app/organisations/[organizationId]/sources/page.tsx`, source API routes in `api/app/sources/router.py` |
| P2 | Evidence-linked structured rules and Admin suggestions review | `api/app/sources/schemas.py`, `api/app/sources/router.py`, `app/app/organisations/rules/`, `app/app/organisations/[organizationId]/rules/page.tsx` |
| P3 | Campaign setup, channel and date window, versioned assets, extraction and stale-scan invalidation | `api/app/campaigns/`, `api/app/assets/media.py`, `api/app/db/models.py`, `api/alembic/versions/0003_campaigns_and_asset_versions.py`, `app/app/organisations/campaigns/`, campaign route pages under `app/app/organisations/[organizationId]/campaigns/` |
| P3 | Optional ClamAV scanning, Tesseract OCR, metadata stripping and approved logo matching | `.env.example`, `docker-compose.yml`, `api/app/assets/media.py`, `api/app/campaigns/router.py`, `api/Dockerfile` |
| P4 | Asynchronous scans, exact checks, evidence validation, campaign fact comparison, progress and cancellation | `api/app/campaigns/scans.py`, `api/app/checks/judgement.py`, `api/app/worker.py`, `api/app/campaigns/router.py`, `app/app/organisations/campaigns/campaign-workspace.tsx` |
| P4 | Labelled evaluation set and metrics | `evals/brandlens.json`, `api/scripts/run_evals.py`, `api/tests/test_campaign_scans.py` |
| P5 | Filtered findings, creator resolution and clarification, version-bound review queue/history, notifications | `api/app/campaigns/router.py`, `api/app/notifications/`, `api/app/db/models.py`, `app/app/organisations/campaigns/campaign-workspace.tsx`, `app/app/organisations/reviews/` |
| P6 | Evidence Map, offer expiry warnings, feedback suggestions, bounded source Q&A and rule-based previews | `api/app/campaigns/router.py`, `api/app/campaigns/scans.py`, `api/app/checks/`, `app/app/organisations/brand-twin.tsx`, `app/app/organisations/campaigns/platform-preview.tsx` |
| P7 | Dashboard, findings and audit views, organization workspace navigation | `api/app/campaigns/router.py`, `api/app/orgs/router.py`, `app/app/organisations/dashboard.tsx`, `app/app/organisations/audit-log.tsx`, `app/app/organisations/[organizationId]/findings/` |
| P8 | Tenant/RBAC protections, CSRF/origin checks, Redis throttles, private file access, append-only audit, export/deletion/retention, prompt-injection safeguards and CI scans | `api/app/auth/dependencies.py`, `api/app/core/rate_limit.py`, `api/app/data_controls.py`, `api/app/orgs/settings_router.py`, `api/alembic/versions/0007_append_only_audit.py`, `api/alembic/versions/0008_retention_controls.py`, `api/tests/test_security_controls.py`, `.github/workflows/ci.yml` |

## Performance notes

The first viewport uses text and a small inline SVG graph rather than a large raster hero image. Public images use `next/image`. Fixed-size images and layout containers avoid image-driven layout shift. The consent controls are fixed-position. Re-run Lighthouse on the deployed origin after configuring the final domain and production runtime; cold server starts and deployment infrastructure affect LCP and total JavaScript measurements.
