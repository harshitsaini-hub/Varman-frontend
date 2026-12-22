# Varman Frontend

React 19 + Vite web client for **Varman (v4.0)** — an open-source facial privacy engine built to raise computational friction against unauthorized facial scraping and deepfake pipelines while preserving user photo privacy.

- **Live Deployment:** `https://varman-frontend.vercel.app`
- **Frontend Repository:** `https://github.com/harshitsaini-hub/Varman-frontend`
- **Backend Repository:** `https://github.com/harshitsaini-hub/varman-backend`

---

## Project Objective

The Varman web client provides a fast, transparent interface for protecting portrait images without surrendering raw biometrics:

1. **Self-Service Onboarding & Authentication:** Users can register any email account directly from the landing page (`/`) or `/register`, sign in at `/login`, or recover credentials via 6-digit email OTP verification at `/forgot-password`.
2. **Hardware-Aware Protection Gating:** Queries `/api/capabilities` on load, failing closed to **Fast Mode (CPU)** (`Light`, `Balanced`, `Aggressive`) on CPU-only servers and presenting an explicit `HTTP 409` consent dialog before falling back if Hard Mode (`F5`) is requested without a server CUDA GPU.
3. **Zero-Knowledge Photo Privacy:** Displays a clear upload privacy guarantee, triggers server-side deletion of unperturbed original photos after processing/failure/cancellation, and encrypts protected images in-browser with **AES-256-GCM** (derived locally via PBKDF2, 600,000 SHA-256 iterations) before uploading ciphertext to `/api/images/{id}/vault`.

---

## Key Features & Routes

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/` | `LandingPage` | Overview, dual-engine interactive simulator (`HeroDemoCard` with Fast + `F5 · GPU`, X-Ray Lens), Fast vs. `F5` mode cards (`#modes`), zero-retention privacy summary (`#privacy`), 3-tier comparison matrix, direct account creation (`#create-account`), and footer links |
| `/login`, `/register`, `/signup` | `AuthPage` | Sign In / Create Account tabs, `"Remember this Device"` storage toggle, normalized email submission |
| `/forgot-password` | `AuthPage` | Hardened 3-step OTP recovery (`request` → `verify-otp` → `reset`) with single active code lifecycle, 3-step progress indicator, accurate 503 diagnostics, and client-side vault key warning |
| `/spec` | `EngineSpecPage` | Verified 150-pair LFW Hard Mode (`F5`) benchmarks, Phase 2 CPU telemetry, 85 passing backend tests (+77 passed, 1 skipped on HF Deploy), honest limitations, and `#privacy` lifecycle |
| `/dashboard` | `DashboardPage` | Protected summary metrics (with honest visual-heuristic framing and real job status badges), storage savings, and recent protection jobs |
| `/upload` | `UploadPage` | Drag-and-drop upload (`15 MB`, `4,096 px`), honest Fast/Hard protection tradeoffs, `HTTP 409` fallback consent modal, cooperative cancellation, AES-256-GCM vault sealing status, and `ImageCompare` inspector |
| `/gallery` | `GalleryPage` | Encrypted Asset Vault (`SecureImage` + IndexedDB cache), seal-status badges (`AES-256-GCM` vs `Unsealed`), search/filter/sort, single & bulk delete |

For the full architecture flow, verified claims registry, simulator calibration, storage keys, API contract, and environment configuration matrix, see [docs/AWCD.md](docs/AWCD.md).

---

## Local Development Setup

### Prerequisites
- **Node.js** 18+ (or 20+ LTS) and `npm`
- Running **Varman Backend** instance (default `http://127.0.0.1:8000`)

### 1. Install Dependencies

```bash
git clone https://github.com/harshitsaini-hub/Varman-frontend.git
cd Varman-frontend
npm ci
```

### 2. Backend Proxy vs. `VITE_API_URL`

- **Recommended for local development:** Leave `VITE_API_URL` unset (or commented out in `.env.local`). `vite.config.js` proxies `/api/*` same-origin to `http://127.0.0.1:8000` in both `npm run dev` (port `5173`) and `npm run preview` (port `3000`), avoiding CORS mismatches and Windows `localhost` IPv6 lookup delays.
- **Custom / remote backend:** Create `.env.local` in `Varman-frontend/` and point `VITE_API_URL` to your backend origin (ensure that origin is allowed in the backend's `CORS_ORIGINS`):

```env
VITE_API_URL=https://shadowkagenou-varman.hf.space
```

### 3. Run Lint, Claims Check, Build & Dev Server

```bash
npm run lint
npm run check:claims
npm run build
npm run dev
```

---

## Production Deployment

Deployed on **Vercel** from the `main` branch (`vercel.json` rewrites SPA routes to `/index.html`). Set `VITE_API_URL` in Vercel Project Environment Variables to the deployed backend origin (for example `https://shadowkagenou-varman.hf.space`).
