# Varman Frontend

React 19 + Vite web client for the **Varman** facial privacy engine.

## Features

- **Mode & Capability Gating:** Queries `/api/capabilities` at load time, failing closed to **Fast Mode (CPU)** when no server CUDA GPU is present and displaying a 409 explicit-consent fallback dialog if Hard Mode is requested without GPU support.
- **Zero-Knowledge Asset Vault:** Derives an in-browser AES-256-GCM key via PBKDF2 (600,000 iterations) so protected assets can be encrypted client-side before upload to `/api/images/{id}/vault` and cached locally in IndexedDB for fast gallery rendering.
- **Inspection Console & Spec Telemetry:** Split-slider, difference heatmap, and noise-lens viewer (`ImageCompare`), plus live backend analytics (`DashboardPage`) and authoritative F5 / Fast Mode documentation (`EngineSpecPage`).

## Local Development

Create `.env.local` in `Varman-frontend/`:

```env
VITE_API_URL=http://localhost:8000
```

Run checks and dev server:

```bash
npm ci
npm run lint
npm run build
npm run dev
```

## Production Deployment

Deployed on Vercel (`main` branch). Set `VITE_API_URL` to the backend origin (for example `https://shadowkagenou-varman.hf.space`).
