# Varman Frontend — Application Working & Config Details (AWCD)

> **Scope:** Authoritative frontend-side reference for how Varman **v4.0** works, how its claims and simulations map to measured backend artifacts, and how every client, API, security, and deployment configuration fits together.  
> **Repositories:** `Varman-frontend` (`https://github.com/harshitsaini-hub/Varman-frontend`) · `Varman-backend` (`https://github.com/harshitsaini-hub/varman-backend`) · `Varman-HF-Deploy` (`ShadowKagenou/Varman`)  
> **Live Endpoints:** Frontend `https://varman-frontend.vercel.app` · Backend `https://shadowkagenou-varman.hf.space`

---

## 1. System Overview & Honest Positioning

Varman is an open-source facial privacy web application built to **raise computational friction** against automated face scraping and recognition pipelines while keeping uploaded portraits usable to human eyes and minimizing server retention.

- **What Varman claims:** Practical disruption with published real-JPEG (`Q50`) calibration, explicit hardware capability gating, immediate raw-upload deletion, and browser-side `AES-256-GCM` vault sealing.
- **What Varman explicitly does not claim:** Permanent or 100% immunity against AI scrapers, biometric evasion benchmarks for CPU Fast Mode, or testing against commercial cloud face APIs (AWS Rekognition, Azure Face, Face++), external detectors (MTCNN/RetinaFace), or adaptive attackers.

---

## 2. Application Working & End-to-End Flows

### 2.1 High-Level Runtime Architecture

```mermaid
flowchart LR
    U["Browser (React 19 + Vite)"] -->|"HTTPS /api/* (Bearer JWT)"| API["FastAPI Backend (Varman-backend / HF Space)"]
    U -->|"Web Crypto API (PBKDF2 + AES-256-GCM)"| IDB["IndexedDB (varman_vault)"]
    U -->|"sessionStorage (varman_vault_key)"| SK["JWK Session Key"]
    API -->|"CPU Default (cpu-basic)"| FAST["Fast Mode (YuNet + Warp + Y-DCT)"]
    API -->|"Server CUDA GPU Only"| HARD["Hard Mode F5 (EOT-PGD + DiffJPEG)"]
    API -->|"Brevo HTTPS (443) / SMTP Fallback"| MAIL["Password Reset OTP Email"]
```

### 2.2 Authentication, Direct Registration & 3-Step OTP Recovery

- **Direct Onboarding (`/` `#create-account`, `/register`, `/signup`) & Sign-In (`/login`):**
  - Emails are trimmed and lowercased client-side before submission (`register` calls `POST /api/auth/register`; `login` sends `application/x-www-form-urlencoded` to `POST /api/auth/login`).
  - Backend returns `{ access_token, token_type, vault_salt, user }` (on `main`).
  - `AuthContext` stores `varman_token` in `localStorage` when `"Remember this Device"` is checked, otherwise `sessionStorage`.
  - Session bootstrap calls `GET /api/auth/me` with a `15000 ms` `AbortController` timeout so cold-starting cloud hosts fail gracefully instead of hanging.
- **Account Recovery (`/forgot-password`):**
  - **Step 1 (`1. Request Code`):** `POST /api/auth/forgot-password/request` — retires prior unconsumed OTPs atomically inside the same DB transaction, stores HMAC-SHA256 hash (`JWT_SECRET`), expires in `10 minutes`, rate-limits (`60s` cooldown/email, `3/hr` email, `10/hr` IP via first `X-Forwarded-For`), dispatches off the event loop via `send_password_reset_email_async()`, and rolls back on delivery error (`HTTP 503`).
  - **Step 2 (`2. Verify Email`):** `POST /api/auth/forgot-password/verify-otp` — validates numeric `^[0-9]{6}$` (whitespace-trimmed), enforces 5-attempt lockout and expiry without consuming the OTP; surfaces `autoComplete="one-time-code"`, expiry/spam guidance, and accurate `503` copy distinguishing `"Email service not configured"` from `"Failed to send email"`.
  - **Step 3 (`3. New Password`):** `POST /api/auth/forgot-password/reset` — re-validates OTP, updates bcrypt hash (`8–72` chars), consumes open OTPs for that user, and preserves `vault_salt`. If an OTP expires between Step 2 and Step 3, `AuthPage` returns to Step 2 with the resend button visible.
  - **Zero-Knowledge Caveat:** Resetting a forgotten password changes the password-derived `AES-256-GCM` key; previously sealed vault ciphertext cannot be decrypted without the old password.

### 2.3 Image Protection, Capability Gating & Raw Photo Purge

```mermaid
sequenceDiagram
    participant C as UploadPage (Browser)
    participant B as FastAPI Backend
    participant W as Protection Worker
    C->>B: GET /api/capabilities
    B-->>C: gpu_available, modes_supported, presets, queue limits
    C->>B: POST /api/images/protect (multipart + mode/preset)
    alt mode=hard on CPU-only host without consent
        B-->>C: HTTP 409 Conflict
        C->>C: Open 409 Fallback Consent Modal
        C->>B: Retry with CPU fallback consent (if user accepts)
    else queue saturated (1 active + 5 pending)
        B-->>C: HTTP 429 Too Many Requests (Retry-After: 30)
    else accepted
        B-->>C: HTTP 202 Accepted (image_id)
        W->>W: Run Fast (CPU) or Hard F5 (CUDA)
        W->>W: Unlink original upload on completion/error/timeout/cancel
        C->>B: Poll GET /api/images/status/{image_id}
        C->>B: GET /api/images/download/{image_id} (plaintext PNG)
        C->>C: Encrypt in browser (AES-256-GCM, random 12-byte IV)
        C->>B: POST /api/images/{image_id}/vault (ciphertext)
        B->>B: Delete server plaintext PNG copy
    end
```

### 2.4 Client-Side Zero-Knowledge Vault & Browser Storage Map

| Storage Location | Key / DB Name | Stored Content | Cleared On |
| :--- | :--- | :--- | :--- |
| `localStorage` or `sessionStorage` | `varman_token` | Bearer JWT access token (`localStorage` if Remember Device enabled) | `logout()`, any `HTTP 401` response |
| `sessionStorage` | `varman_vault_key` | Extractable JWK `AES-GCM` (256-bit) key derived via `PBKDF2` (`600,000` SHA-256 iterations, 32-byte per-user `vault_salt`) | `logout()`, tab/window close |
| `IndexedDB` | `varman_vault` (`v1`, store: `images`) | Decrypted image blobs + metadata cache for fast gallery reloads | `logout()` (`clearVaultCache()`), asset delete (`deleteCachedImage()`) |
| `sessionStorage` | `varman_onboarding_dismissed` | Boolean string hiding Dashboard 3-step onboarding card | Tab close |
| `sessionStorage` | `varman_upload_logs`, `varman_guide_*` | Legacy session UI keys cleared defensively | `logout()` |

- **Ciphertext wire format (`src/utils/cryptoVault.js`):** `[12-byte random IV] + [AES-256-GCM ciphertext + 16-byte auth tag]`.
- **Single/Bulk Delete & Purge:** `DELETE /api/images/{id}`, `DELETE /api/images/purge-all`, and `DELETE /api/auth/terminate-account` remove server-side records/files; the client also removes cached blobs from `varman_vault` IndexedDB.

---

## 3. Frontend Route & Component Map

| Route | Component | Access | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage` | Public | Hero + `HeroDemoCard` simulator, `#create-account` direct registration, `#modes` (`Fast` vs `F5`), `#architecture` (4 stages), `#privacy` summary, 3-column comparison matrix, CTA banner, and navigation footer |
| `/login`, `/register`, `/signup` | `AuthPage` (lazy-loaded) | Public | Sign In / Create Account tabs, `"Remember this Device"`, normalized email submission; lazy-loads `WebThreads` WebGL backdrop |
| `/forgot-password` | `AuthPage` (lazy-loaded) | Public | 3-step OTP recovery (`1. Request Code`, `2. Verify Email`, `3. New Password`), accurate `503` copy, vault warning |
| `/spec` | `EngineSpecPage` (lazy-loaded) | Public | 150-pair LFW Q50 benchmark table, Phase 2 CPU telemetry, parity/queue/VRAM cards, honest limitations, `#privacy` lifecycle, 4 runtime guardrail stages |
| `/awcd` (`/docs` redirect) | `AwcdPage` (lazy-loaded) | Public | Interactive AWCD reference (`Working Flow`, `Claims Registry`, `Config Matrix`, `Simulator Calibration`) pulling directly from `src/data/varmanSpec.js` with `?tab=` deep-linking and live filters |
| `/dashboard` | `DashboardPage` (lazy-loaded) | Protected | Onboarding banner, `/api/analytics/summary` KPI cards, honest visual-heuristic framing (`Y-NPR`), `AES-256-GCM` sealing card, status-accurate recent operations |
| `/upload` | `UploadPage` (lazy-loaded) | Protected | Drag-and-drop upload (`15 MB`, `4,096 px / 16.7 MP`), privacy guarantee card, `/api/capabilities` fail-closed gating, `HTTP 409` consent modal, cooperative cancel, vault sealing badge, `ImageCompare` |
| `/gallery` | `GalleryPage` (lazy-loaded) | Protected | Vault gallery (`SecureImage` + IndexedDB), `AES-256-GCM` vs `Unsealed` badges, search (`?q=`), filter/sort, single & bulk delete confirmation |

Core shared modules:
- `src/api.js`: Normalizes `VITE_API_URL` (default `/api`, always ending in `/api`), injects `Authorization: Bearer <token>`, clears stale token on `401` without forcing redirect on public pages.
- `src/context/AuthContext.jsx`: Manages `user`, `loading`, `vaultKey`, `login`, `register`, `logout`, and 15 s bootstrap timeout.
- `src/components/HeroDemoCard.jsx`: Interactive dual-engine simulator (Section 5).
- `src/components/ImageCompare.jsx`: Interactive before/after comparison and heatmap inspection on `/upload`.
- `src/components/SecureImage.jsx`: Fetches vault-sealed blobs, decrypts with `vaultKey`, caches in IndexedDB.
- `src/components/Navbar.jsx` & `src/components/Sidebar.jsx`: Shared navigation including `/spec` links, asset purge, and account termination controls.
- `src/utils/errorHandler.js`: `getErrorMessage()` guaranteed primitive-string extractor preventing React `#31` crashes on FastAPI validation payloads.

---

## 4. Verified Claims, Metrics & Boundaries Registry

Every numerical claim displayed in `Varman-frontend` should match the table below.

### 4.1 Hard Mode (`F5` · `PasteAwareProtectionEngine`, Server CUDA GPU)

- **Benchmark Scope:** 150 genuine LFW pairs (`250×250 px`), real `JPEG Q50`, cosine similarity on L2-normalized embeddings, `1% FAR` calibrated threshold (`N=1,500`). Unprotected control flipped at most `0.35%` across `Q50–Q95`.
- **Engine Parameters:** `25` MI-FGSM / PGD steps (`μ = 0.9`), `ε = 8/255` luminance-only, `1.15×` feathered elliptical mask (`rx=48, ry=57, feather_sigma=4.0`), `DiffJPEG Q∈[50, 95]`, online re-alignment jitter (`±5%` scale, `±2 px` translation), dual surrogates (`ArcFace` + `FaceNet`, `w_fn = 1.0`).

| Model | Role | 1% FAR τ | Production Flip Rate | Research F5 Ref | Post-Protection Match |
| :--- | :--- | ---: | ---: | ---: | ---: |
| FaceNet (Inception-ResNet-v1) | Surrogate | `0.3754` | `65.73%` (94/143) | `67.83%` (97/143) | `34.27%` |
| ArcFace (IResNet-50) | Surrogate | `0.1476` | `35.21%` (50/142) | `36.62%` (52/142) | `64.79%` |
| SFace (OpenCV SF) | Held-Out | `0.2920` | `39.72%` (56/141) | `41.84%` (59/141) | `60.28%` |
| MobileFaceNet (ONNX) | Held-Out | `0.1688` | `35.21%` (50/142) | `36.62%` (52/142) | `64.79%` |
| **4-Model Mean** | All 4 | — | **`43.97%`** | `45.73%` | `56.03%` |
| **Held-Out Mean** | Unseen | — | **`37.47%`** | `39.23%` | `62.53%` |

- **F5 Visual & Latency:** Whole-Image SSIM `0.9733` · 1.2× Face SSIM `0.9010` · CUDA Latency `2.11 s / pair`.

### 4.2 Fast Mode (`ProtectionEngine`, CPU ONNX Live Default)

Measured across 3 sample portraits (`benchmarks/phase2_results.json`) vs. runtime guardrail targets (`app/protection/protection_engine.py`):

| Preset | Runtime Warp | Runtime DCT | Runtime SSIM Target | Phase 2 Global SSIM | Phase 2 Face SSIM (1.2×) | PSNR | Shift Δpx | Latency |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Light` | `0.5%` | `3.0` | `≥ 0.95` | `0.9780` | `0.9671` | `41.28 dB` | `1.04 px` | `700 ms` |
| `Balanced` | `1.5%` | `10.0` | `≥ 0.90` | `0.9502` | `0.9326` | `38.05 dB` | `1.06 px` | `934 ms` |
| `Aggressive` | `2.5%` | `18.0` | `≥ 0.85` | `0.9348` | `0.9186` | `37.02 dB` | `1.03 px` | `1,321 ms` |

- **Mandatory disclaimer:** Fast Mode is a lightweight visual heuristic and has **not** been benchmarked to the F5 LFW biometric evasion standard. `Y-NPR` values reflect quantized energy ratios (heuristic), not biometric evasion.

### 4.3 Reliability, Limits & Automated Tests

- **Automated Suites (latest verified runs):** `Varman-backend` **`85 passed`** (`pytest -q`, mocked Brevo/SMTP + in-memory SQLite, includes `test_repo_hygiene.py`); `Varman-HF-Deploy` **`77 passed, 1 skipped`** (skipped `test_benchmark_metrics.py:10` due to excluded `benchmarks` directory).
- **Queue & Bounds:** `1` active worker + max `5` pending (`HTTP 429`, `Retry-After: 30`); max upload `15 MB`, `4,096 px / 16.7 MP`, `jpg/jpeg/png/webp`.
- **Published Limitations:** Free-tier HF Space runs CPU Fast Mode only; no commercial cloud API or adaptive attacker testing; `5` slight / `5` clear micro-texture ratings at `100%` zoom (10-sample F5 review); `>512×512` images have non-8 px-aligned context crop phase shift; `>45°` yaw reduces landmark accuracy; ephemeral free Space disk resets across restarts; forgotten-password reset invalidates prior encrypted vault items.

---

## 5. Interactive Simulator (`HeroDemoCard.jsx`) Internals

- **Modes & Presets:** `Light` (`30%`), `Balanced` (`65%`), `Aggressive` (`95%`), and `F5 · GPU`. Slider maps `<34 → Light`, `34–67 → Balanced`, `>67 → Aggressive` (matching `strength_to_preset()` in backend `app/protection/engine.py`).
- **Interpolation & Grounding:** Fast Mode metrics interpolate linearly between `FAST_ANCHORS` (`0.978/0.967/41.28/700`, `0.9502/0.9326/38.05/934`, `0.9348/0.9186/37.02/1321`), hitting exact Phase 2 values at preset anchors. Hard Mode (`F5`) shows exact measured `0.973 / 0.901 / 43.97% / 2.11 s` and keeps the Q50 evasion readout fixed while scrubbing the `DiffJPEG Q50–Q95` compression visual preview (no unmeasured Q95 evasion extrapolations).
- **Visual Controls:**
  - SVG `viewBox="0 12 280 186"` matched to `aspect-[3/2]` viewport (`280/186 ≈ 1.505`).
  - Unique `useId()`-scoped `<clipPath>` (cursor X-Ray Lens) and `<radialGradient>` (`1.15×` F5 feathered ellipse mask).
  - Deterministic 6×6 `DCT_CELLS` grid (no `Math.random()` during render).
  - Interactive 5 YuNet anchor keypoints (`Right Eye`, `Left Eye`, `Nose Tip`, `Right Mouth`, `Left Mouth`) with `r="11"` transparent hit targets for smooth hover inspection.
  - **`Simulate Run`** button (or viewport click) steps through 4 pipeline stages at `[320, 680, 1080, 1460] ms` with laser scan sweep and `F5` step counter (`1 → 13 → 25/25`).
- **View Modes:** `Original` (zero shift, `SSIM 1.000`), `Protected` (vectors + X-Ray Lens + SSIM badge), `AI / Q50 View` (shows `150-LFW Q50 Model Flip Rates` bar panel in `F5`, honest heuristic disclaimer in CPU Fast Mode, or full 14× signed `|ΔY|` heatmap in `Local Photo Sandbox`).
- **Zero-Upload Local Photo Sandbox (`src/utils/localSandbox.js`):** Lazy-loaded via dynamic `import()` when visitors switch to `Local Photo Sandbox`, drop/pick a local `JPEG/PNG/WebP` (`≤15 MB`), or click **Load Sample Portrait**. Processes pixels strictly in browser memory via HTML5 `<canvas>` 8×8 Y-channel mid-frequency DCT perturbation (plus browser `JPEG Q50–Q95` round-trip in `F5` mode), computes live luminance SSIM / PSNR / max `|ΔY|`, renders a 14× amplified signed `|ΔY|` X-Ray Lens, and revokes object URLs on clear/unmount.
- **Privacy Lifecycle Stepper (`PRIVACY_LIFECYCLE_STEPS`):** Interactive 5-step bar (`01 Upload → 02 Protect → 03 os.remove → 04 PBKDF2/AES-256-GCM → 05 Server Deletes PNG`) sourced from `src/data/varmanSpec.js` with manual click and **Trace Steps** playback.

---

## 6. Configuration & Deployment Reference

### 6.1 Frontend Configuration (`Varman-frontend`)

| Item | File / Key | Default / Value | Notes |
| :--- | :--- | :--- | :--- |
| API Base URL | `VITE_API_URL` (`.env.local` / Vercel Env) | Unset → `/api` | Normalized by `src/api.js` to always end in `/api`. In production set to `https://shadowkagenou-varman.hf.space`. |
| Dev Proxy | `vite.config.js` (`server.proxy`) | `/api → http://127.0.0.1:8000` | Used by `npm run dev` (port `5173`) and `npm run preview` (port `3000`). Avoids CORS/IPv6 delays locally. |
| SPA Rewrite | `vercel.json` | `/(.*) → /index.html` | Required for client-side routes (`/spec`, `/forgot-password`, `/upload`, etc.) on Vercel. |
| Container Build | `Dockerfile` | `node:20-alpine`, port `3000` | Runs `npm ci`, `npm run build`, and `npm run preview -- --host 0.0.0.0 --port 3000`. |
| Scripts | `package.json` | `dev`, `build`, `lint`, `check:claims`, `preview` | React `19.2.5`, Vite `8.0.10`, React Router `7.18.0`, Axios `1.16.0`, Lucide React `1.20.0`, OGL `1.0.11`. |
| Linting | `eslint.config.js` | ESLint 10 flat config | `no-unused-vars` error (ignores `^React$` and `^_`); `react-hooks/set-state-in-effect` and `exhaustive-deps` disabled. |

### 6.2 Backend Env Contract Consumed by Frontend

*Values are configured in backend `.env` or Hugging Face Space Secrets — never commit real secrets or personal emails.*

| Variable | Default (`config.py`) | Purpose / Frontend Impact |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite+aiosqlite:///./varman.db` | Async DB backend (`sqlite+aiosqlite`, `postgresql+asyncpg`, `mysql+aiomysql`). |
| `JWT_SECRET` / `JWT_ALGORITHM` | `""` / `HS256` | Signs JWTs (`ACCESS_TOKEN_EXPIRE_MINUTES=60`) and HMAC-SHA256 OTP hashes. |
| `CORS_ORIGINS` | Localhost + `https://varman-frontend.vercel.app` | Must include deployed frontend origin for browser `OPTIONS` preflight & API calls. |
| `EMAIL_PROVIDER` / `BREVO_API_KEY` / `EMAIL_FROM` | `""` | Brevo HTTPS (`443`) required on HF Spaces (outbound SMTP ports `25/465/587` blocked). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | `smtp.gmail.com` / `587` / `""` | SMTP fallback (`SMTP_SSL` on `465`, `STARTTLS` otherwise). |
| `APP_ENV` / `DEV_PRINT_OTP` | `production` / `False` | Production never logs OTPs; unconfigured provider returns `HTTP 503 "Email service not configured"`. |
| `REVEAL_UNREGISTERED_EMAIL` | `True` (`false` in `.env.example` & HF Space) | Controls uniform `200` / normalized `400` responses vs. detailed dev hints on `/forgot-password/*`. |
| `MAX_UPLOAD_FILES` / `MAX_UPLOAD_BYTES` / `ALLOWED_EXTENSIONS` | `10` / `15728640` / `jpg,jpeg,png,webp` | Enforced on `POST /api/images/protect` and echoed in `UploadPage` copy. |
| `DEVICE` / `DEFAULT_PRESET` / `CV2_THREADS` / `ONNX_THREADS` | `cpu` / `Balanced` / `1` / `1` | Drives `/api/capabilities` `gpu_available` and Fast Mode execution. |

### 6.3 API Endpoint Contract Used by Frontend

| Method & Path | Frontend Caller | Purpose |
| :--- | :--- | :--- |
| `GET /`, `GET /health` | Ops / browser checks | Online status (`{"status":"ok","service":"varman"}`) |
| `GET /api/capabilities` (alias `/capabilities`) | `UploadPage` | Fail-closed GPU/Fast/Hard gating, presets, queue depth |
| `POST /api/auth/register`, `POST /api/auth/login` | `AuthContext` | Account creation & OAuth2 form login returning JWT + `vault_salt` |
| `GET /api/auth/me` | `AuthContext` | Session hydration (`15s` abort timeout) |
| `POST /api/auth/forgot-password/request` (alias `/forgot-password`) | `AuthPage` | Generate & email 6-digit OTP; retire prior unused OTPs |
| `POST /api/auth/forgot-password/verify-otp` | `AuthPage` | Non-consuming 6-digit OTP verification |
| `POST /api/auth/forgot-password/reset` | `AuthPage` | Reset password hash & consume open OTPs |
| `DELETE /api/auth/terminate-account` | `Sidebar` | Delete user account & storage directory |
| `POST /api/images/protect` | `UploadPage` | Enqueue protection (`202` accepted, `409` CPU consent, `429` queue full) |
| `POST /api/images/cancel/{image_id}` | `UploadPage` | Cooperative cancellation |
| `GET /api/images/status/{image_id}` | `UploadPage` | Poll progress & metrics |
| `GET /api/images/list` | `DashboardPage`, `GalleryPage` | List user-scoped assets & seal flags |
| `GET /api/images/download/{image_id}` | `UploadPage`, `GalleryPage`, `SecureImage` | Download plaintext PNG (before sealing) or encrypted vault blob |
| `POST /api/images/{image_id}/vault` | `UploadPage` | Upload browser-encrypted ciphertext & delete server plaintext PNG |
| `DELETE /api/images/{image_id}`, `DELETE /api/images/purge-all` | `GalleryPage`, `Sidebar` | Delete single or all assets |
| `GET /api/analytics/summary` | `DashboardPage` | Aggregated SSIM, PSNR, compute time, storage bytes |

### 6.4 Deployment Workflow

- **`Varman-frontend` → Vercel:** Push to `main` (`https://github.com/harshitsaini-hub/Varman-frontend`). Keep `release/v4.0.0` synced only when intentionally backporting fixes.
- **`Varman-backend` → GitHub:** Push to `main` (`https://github.com/harshitsaini-hub/varman-backend`).
- **`Varman-HF-Deploy` → Hugging Face Space (`ShadowKagenou/Varman`):** Hugging Face deprecated Git HTTPS account passwords; authenticate once with `hf auth login --add-to-git-credential` (Write token) and deploy runtime changes atomically via `HfApi().create_commit(repo_type="space", revision="main", parent_commit=...)`, then `git fetch origin` and align local `main`. Verify `HfApi().get_space_runtime("ShadowKagenou/Varman")` transitions to `RUNNING` (`cpu-basic`).

---

## 7. Suggestions to Keep Claims, Docs & Simulations Centralized and Maintainable

1. **Single Source of Truth (`src/data/varmanSpec.js`) — Implemented:**
   - Verified constants (`VARMAN_VERSION`, `TEST_SUITE`, `LIMITS`, `VAULT_CRYPTO`, `FAST_PRESETS`, `FAST_PRESET_LIST`, `FAST_MODE_SUMMARY`, `F5_BENCHMARK`, `SIMULATION_STAGES`) now live in `src/data/varmanSpec.js` (plain dependency-free ES module) and are imported across `HeroDemoCard.jsx`, `LandingPage.jsx`, `EngineSpecPage.jsx`, `UploadPage.jsx`, and `DashboardPage.jsx`.
2. **Automated Claims & Consistency Check (`scripts/check-claims.mjs`) — Implemented:**
   - Wired into `package.json` (`"check:claims": "node scripts/check-claims.mjs"`) to run alongside `npm run lint` and `npm run build`. Validates `src/data/varmanSpec.js` mathematical invariants (F5 model/held-out means, Fast preset bounds, PBKDF2/upload limits, positive test counts), required spec imports across the 5 core consumer files, banned overclaims / stale metric strings / stale `<N> Tests Passing` counts, and secret/email/local-path hygiene across `src/`, `index.html`, `README.md`, and `docs/`.
3. **Dedicated In-App `/awcd` (and `/docs` Redirect) Route — Lazy-Loaded — Implemented:**
   - Added `src/pages/AwcdPage.jsx` via `React.lazy` + `Suspense` in `src/App.jsx`, rendering interactive tabs (`Working Flow`, `Claims Registry`, `Config Matrix`, `Simulator Calibration`) with `?tab=` deep-linking, keyboard navigation, live search/filters, and an interactive slider band tester backed directly by `src/data/varmanSpec.js`. Linked from `Navbar.jsx`, `Sidebar.jsx`, `LandingPage.jsx` footer, and `EngineSpecPage.jsx`, with `docs/AWCD.md` kept as the Markdown mirror and `AwcdPage.jsx` added to `SPEC_CONSUMERS` in `scripts/check-claims.mjs`.
4. **Code-Split Heavy Routes & WebGL Background (`React.lazy`) — Implemented:**
   - Lazy-loaded `AuthPage`, `DashboardPage`, `UploadPage`, `GalleryPage`, `EngineSpecPage`, and `AwcdPage` in `src/App.jsx` (keeping `LandingPage` eager for fast first paint, and scoping protected route `Suspense` inside `ProtectedRoute` so `Navbar`/`Sidebar` stay mounted during workspace navigation) and lazy-loaded `WebThreads` (`ogl`) inside `AuthPage.jsx` with `<Suspense fallback={null}>`.
   - Entry chunk `index-*.js` dropped from `576.22 kB` (`169.19 kB` gzip) to `406.51 kB` (`128.82 kB` gzip) with zero Vite chunk-size warnings (`WebThreads` `51.10 kB`, `AwcdPage` `42.05 kB`, `EngineSpecPage` `34.51 kB`, `UploadPage` `32.49 kB`, `AuthPage` `20.70 kB`, `DashboardPage` `17.56 kB`, `GalleryPage` `15.37 kB`).
5. **Upgrade `HeroDemoCard` with a Zero-Upload Local Photo Sandbox — Implemented:**
   - Added a `Local Photo Sandbox` mode in `HeroDemoCard.jsx` backed by lazy-loaded `src/utils/localSandbox.js` (zero network upload, dynamic `import()`, built-in Canvas sample portrait, drag-and-drop/file picker `≤15 MB`, real 8×8 Y-channel DCT + optional JPEG `Q50–Q95` round-trip, live luminance SSIM/PSNR/max `|ΔY|`, and 14× signed `|ΔY|` X-Ray Lens) alongside the interactive 5-step **Privacy Lifecycle Stepper** sourced from `PRIVACY_LIFECYCLE_STEPS` in `src/data/varmanSpec.js` and verified in `scripts/check-claims.mjs`.
6. **GitHub Actions Checks & Optional HF Auto-Sync — Implemented:**
   - Added `.github/workflows/ci.yml` in `Varman-frontend` (Node 20, `npm ci`, `npm run lint`, `npm run check:claims`, `npm run build` on `main` pushes and pull requests).
   - Added `.github/workflows/deploy-hf-space.yml` and `scripts/sync_hf_space.py` in `Varman-backend` (stages only git-tracked runtime files — `app/`, `weights/`, `Dockerfile`, `.dockerignore`, `requirements.txt`, `pyproject.toml`, `pytest.ini` — never overwriting the HF Space `README.md` YAML frontmatter; skips cleanly when `HF_TOKEN` is unset).
