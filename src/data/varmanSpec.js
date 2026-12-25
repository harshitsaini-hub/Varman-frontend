/**
 * Varman v4.0 — Single Source of Truth for Metrics, Presets, Claims & Limits
 *
 * Plain ES module (no JSX/CSS) so both React components and automated check
 * scripts (e.g. future claims/consistency guards) can import the exact same
 * verified values.
 *
 * Sources:
 *   - Fast Mode runtime presets: Varman-backend/app/protection/protection_engine.py
 *   - Fast Mode empirical averages: benchmarks/phase2_results.json
 *   - Hard Mode (F5) LFW Q50 benchmark: Varman-backend/docs/VARMAN_4.0_RELEASE_AND_CLOSURE_REPORT.md
 *   - Automated test suites: pytest -q on Varman-backend and Varman-HF-Deploy
 */

export const VARMAN_VERSION = 'v4.0';

export const TEST_SUITE = {
  backendPassed: 85,
  hfDeployPassed: 77,
  hfDeploySkipped: 1,
  hfDeploySkipNote: 'benchmarks is excluded',
};

export const LIMITS = {
  maxUploadMb: 15,
  maxDimensionPx: 4096,
  maxDimensionLabel: '4,096 px',
  maxMegapixels: 16.7,
  allowedFormatsLabel: 'JPEG, PNG, or WebP',
  activeWorkers: 1,
  maxQueuePending: 5,
  retryAfterSeconds: 30,
  maxYawDegrees: 45,
};

export const VAULT_CRYPTO = {
  cipher: 'AES-256-GCM',
  kdf: 'PBKDF2',
  pbkdf2Iterations: 600_000,
  pbkdf2IterationsLabel: '600,000',
  pbkdf2ShortLabel: '600k',
  hash: 'SHA-256',
  ivBytes: 12,
};

export const FAST_PRESETS = {
  Light: {
    name: 'Light',
    simLevel: 30,
    warpPct: 0.5,
    dctStrength: 3.0,
    targetSsim: 0.95,
    phase2GlobalSsim: 0.978,
    phase2FaceSsim: 0.9671,
    phase2Psnr: 41.28,
    phase2WarpPx: 1.04,
    phase2LatencyMs: 700,
    phase2LatencyLabel: '700 ms',
    phase2CheckLabel: '≥ 0.95',
    phase2FaceCheckLabel: '≥ 0.90',
    lInf: 73,
    yNprAvg: 104.35,
    yNprQ95: 113.05,
    yNprQ85: 97.94,
    yNprQ75: 96.09,
    yNprQ60: 137.15,
    yNprScaledQ75: 77.54,
  },
  Balanced: {
    name: 'Balanced',
    simLevel: 65,
    warpPct: 1.5,
    dctStrength: 10.0,
    targetSsim: 0.9,
    phase2GlobalSsim: 0.9502,
    phase2FaceSsim: 0.9326,
    phase2Psnr: 38.05,
    phase2WarpPx: 1.06,
    phase2LatencyMs: 934,
    phase2LatencyLabel: '934 ms',
    phase2CheckLabel: '≥ 0.92',
    phase2FaceCheckLabel: '≥ 0.90',
    lInf: 116,
    yNprAvg: 95.32,
    yNprQ95: 113.37,
    yNprQ85: 96.06,
    yNprQ75: 90.28,
    yNprQ60: 113.81,
    yNprScaledQ75: 63.06,
  },
  Aggressive: {
    name: 'Aggressive',
    simLevel: 95,
    warpPct: 2.5,
    dctStrength: 18.0,
    targetSsim: 0.85,
    phase2GlobalSsim: 0.9348,
    phase2FaceSsim: 0.9186,
    phase2Psnr: 37.02,
    phase2WarpPx: 1.03,
    phase2LatencyMs: 1321,
    phase2LatencyLabel: '1,321 ms',
    phase2CheckLabel: '≥ 0.90',
    phase2FaceCheckLabel: '≥ 0.90',
    lInf: 127,
    yNprAvg: 93.69,
    yNprQ95: 110.92,
    yNprQ85: 99.66,
    yNprQ75: 90.65,
    yNprQ60: 107.8,
    yNprScaledQ75: 59.42,
  },
};

export const FAST_PRESET_LIST = [
  FAST_PRESETS.Light,
  FAST_PRESETS.Balanced,
  FAST_PRESETS.Aggressive,
];

export const FAST_MODE_SUMMARY = {
  minLatencyMs: FAST_PRESETS.Light.phase2LatencyMs,
  maxLatencyMs: FAST_PRESETS.Aggressive.phase2LatencyMs,
  latencyRangeLabel: '700–1,321 ms',
  ssimRangeLabel: '0.935–0.978',
  minRuntimeTargetSsim: 0.9,
  disclaimer: 'Visual heuristic — not LFW-benchmarked',
};

export const F5_BENCHMARK = {
  pairs: 150,
  resolution: '250×250 px',
  jpegQuality: 50,
  diffJpegRange: 'Q∈[50,95]',
  farPercent: '1% FAR',
  farSamples: '1,500',
  steps: 25,
  epsLabel: '8/255',
  alphaDefault: 0.0045,
  maskScale: 1.15,
  maskRadiiLabel: '48×57',
  wFn: 1.0,
  meanEvasion: 43.97,
  meanEvasionLabel: '43.97%',
  researchMeanEvasionLabel: '45.73%',
  meanPostMatchLabel: '56.03%',
  meanDeltaLabel: '-1.76%',
  heldOutEvasion: 37.47,
  heldOutEvasionLabel: '37.47%',
  researchHeldOutLabel: '39.23%',
  heldOutPostMatchLabel: '62.53%',
  heldOutDeltaLabel: '-1.76%',
  wholeSsim: 0.9733,
  faceSsim: 0.901,
  cudaLatencySec: 2.11,
  cudaLatencyLabel: '2.11 s',
  unprotectedMaxFlipLabel: '0.35%',
  // Canonical table order (EngineSpecPage). HeroDemoCard sorts descending by flipRate.
  models: [
    {
      name: 'FaceNet',
      fullName: 'FaceNet (Inception-ResNet-v1)',
      role: 'Surrogate',
      tau: '0.3754',
      flipRate: 65.73,
      flipCounts: '94/143',
      refRateLabel: '67.83% (97/143)',
      postMatch: '34.27%',
      delta: '-2.10%',
    },
    {
      name: 'ArcFace',
      fullName: 'ArcFace (IResNet-50)',
      role: 'Surrogate',
      tau: '0.1476',
      flipRate: 35.21,
      flipCounts: '50/142',
      refRateLabel: '36.62% (52/142)',
      postMatch: '64.79%',
      delta: '-1.41%',
    },
    {
      name: 'SFace',
      fullName: 'SFace (OpenCV SF)',
      role: 'Held-Out',
      tau: '0.2920',
      flipRate: 39.72,
      flipCounts: '56/141',
      refRateLabel: '41.84% (59/141)',
      postMatch: '60.28%',
      delta: '-2.12%',
    },
    {
      name: 'MobileFaceNet',
      fullName: 'MobileFaceNet (ONNX)',
      role: 'Held-Out',
      tau: '0.1688',
      flipRate: 35.21,
      flipCounts: '50/142',
      refRateLabel: '36.62% (52/142)',
      postMatch: '64.79%',
      delta: '-1.41%',
    },
  ],
};

export const SIMULATION_STAGES = {
  fast: [
    '01 YuNet ONNX Detect',
    '02 Gaussian Micro-Warp',
    '03 Y-Channel 8x8 DCT',
    '04 SSIM Guardrail Pass',
  ],
  hard: [
    '01 YuNet Face Align (112x112)',
    '02 1.15x Feathered Ellipse Mask',
    '03 25-Step EOT-PGD + DiffJPEG',
    '04 Dual-Surrogate Q50 Verified',
  ],
};

export const PROJECT_ENDPOINTS = {
  frontendUrl: 'https://varman-frontend.vercel.app',
  backendUrl: 'https://shadowkagenou-varman.hf.space',
  frontendRepo: 'https://github.com/harshitsaini-hub/Varman-frontend',
  backendRepo: 'https://github.com/harshitsaini-hub/varman-backend',
  hfSpaceId: 'ShadowKagenou/Varman',
  awcdMarkdownUrl: 'https://github.com/harshitsaini-hub/Varman-frontend/blob/main/docs/AWCD.md',
};

export const SIMULATOR_CALIBRATION = {
  svgViewBox: '0 12 280 186',
  viewportAspect: '3 / 2 (280/186 ≈ 1.505)',
  dctGridSize: '6×6 (36 deterministic cells)',
  keypointCount: 5,
  hitTargetRadiusPx: 11,
  scanStagesMs: [320, 680, 1080, 1460],
  f5StepTicks: [1, 13, 25],
  sliderBands: [
    { range: '0–33%', min: 0, max: 33, preset: 'Light' },
    { range: '34–67%', min: 34, max: 67, preset: 'Balanced' },
    { range: '68–100%', min: 68, max: 100, preset: 'Aggressive' },
  ],
  viewModes: [
    { id: 'original', label: 'Original', behavior: 'Zero warp shift, SSIM 1.000 baseline.' },
    {
      id: 'protected',
      label: 'Protected',
      behavior: 'Warp vectors, cursor X-Ray Lens, and calibrated SSIM badge.',
    },
    {
      id: 'ai_view',
      label: 'AI / Q50 View',
      behavior: 'Shows 150-LFW Q50 flip bars in F5, or honest heuristic disclaimer in CPU Fast Mode.',
    },
  ],
};

export const WORKING_FLOWS = [
  {
    id: 'auth-otp',
    title: 'Auth, Onboarding & 3-Step OTP Recovery',
    summary: 'Trimmed/lowercased credentials, Bearer JWT storage, 15s session bootstrap timeout, and transactional HMAC-SHA256 OTP reset.',
    steps: [
      {
        stage: '01',
        title: 'Direct Sign-Up / Sign-In',
        detail:
          'Landing #create-account, /register, and /signup submit POST /api/auth/register; /login posts application/x-www-form-urlencoded to POST /api/auth/login and receives { access_token, token_type, vault_salt, user }.',
      },
      {
        stage: '02',
        title: 'Session Bootstrap (15s Timeout)',
        detail:
          'AuthContext stores varman_token in localStorage (if Remember Device is checked) or sessionStorage, and hydrates via GET /api/auth/me with a 15,000 ms AbortController timeout.',
      },
      {
        stage: '03',
        title: 'Step 1 — Request OTP Code',
        detail:
          'POST /api/auth/forgot-password/request retires prior unused OTPs atomically, hashes a 6-digit code with HMAC-SHA256 (JWT_SECRET), enforces 60s cooldown / 3/hr email / 10/hr IP limits, and sends off-loop via Brevo HTTPS (SMTP fallback).',
      },
      {
        stage: '04',
        title: 'Step 2 & 3 — Verify & Reset',
        detail:
          'verify-otp validates ^[0-9]{6}$ without consuming the code (5-attempt lockout, 10-min expiry); reset re-validates, updates the bcrypt hash (8–72 chars), consumes open OTPs, and keeps vault_salt. Resetting changes the derived vault key, so prior encrypted blobs need the old password.',
      },
    ],
  },
  {
    id: 'protection-pipeline',
    title: 'Protection, Capability Gating & Raw Purge',
    summary: 'Fail-closed GPU detection, HTTP 409 CPU fallback consent modal, queue backpressure, and immediate raw-upload deletion.',
    steps: [
      {
        stage: '01',
        title: 'Probe Host Capabilities',
        detail:
          'UploadPage calls GET /api/capabilities to learn gpu_available, modes_supported, presets, and queue depth before allowing Hard Mode (F5).',
      },
      {
        stage: '02',
        title: 'Enqueue or Gate (409 / 429)',
        detail:
          'POST /api/images/protect returns 202 Accepted (image_id), 409 Conflict if Hard Mode is requested on a CPU-only host without consent (opening the consent modal), or 429 Too Many Requests when 1 active + 5 pending slots are full (Retry-After: 30).',
      },
      {
        stage: '03',
        title: 'Worker Execution & Unlink',
        detail:
          'Fast Mode (YuNet + Warp + Y-DCT) or Hard Mode F5 (25-step EOT-PGD + DiffJPEG) runs in the worker and immediately unlinks the raw uploaded file on completion, error, timeout, or cancel.',
      },
      {
        stage: '04',
        title: 'Poll & Download Plaintext PNG',
        detail:
          'Client polls GET /api/images/status/{image_id} (with cooperative cancel via POST /api/images/cancel/{image_id}), then downloads the processed PNG once for browser-side vault sealing.',
      },
    ],
  },
  {
    id: 'vault-sealing',
    title: 'Client-Side Zero-Knowledge Vault & Purge',
    summary: 'Browser Web Crypto key derivation, AES-256-GCM sealing, plaintext deletion on the server, and IndexedDB caching.',
    steps: [
      {
        stage: '01',
        title: 'Derive Key in Browser',
        detail: `PBKDF2 (${VAULT_CRYPTO.pbkdf2IterationsLabel} ${VAULT_CRYPTO.hash} iterations, 32-byte per-user vault_salt) derives an extractable 256-bit ${VAULT_CRYPTO.cipher} JWK kept only in sessionStorage (varman_vault_key).`,
      },
      {
        stage: '02',
        title: 'Encrypt & Upload Ciphertext',
        detail: `Browser encrypts the protected PNG with a random ${VAULT_CRYPTO.ivBytes}-byte IV using wire format [12B IV] + [ciphertext + 16B tag], then uploads it to POST /api/images/{image_id}/vault.`,
      },
      {
        stage: '03',
        title: 'Delete Server Plaintext Copy',
        detail: 'Upon receiving valid ciphertext, the backend deletes its plaintext PNG copy. Only encrypted vault bytes remain stored server-side.',
      },
      {
        stage: '04',
        title: 'Cache, Delete & Account Purge',
        detail:
          'SecureImage decrypts into IndexedDB (varman_vault) for fast gallery loads; logout clears token, key, and cache. Single delete, purge-all, and terminate-account delete server records/files and local cached blobs.',
      },
    ],
  },
];

export const BROWSER_STORAGE_MAP = [
  {
    location: 'localStorage or sessionStorage',
    key: 'varman_token',
    content: 'Bearer JWT access token (localStorage when Remember this Device is checked)',
    clearedOn: 'logout(), any HTTP 401 response',
  },
  {
    location: 'sessionStorage',
    key: 'varman_vault_key',
    content: `Extractable JWK ${VAULT_CRYPTO.cipher} key (${VAULT_CRYPTO.kdf} ${VAULT_CRYPTO.pbkdf2IterationsLabel} ${VAULT_CRYPTO.hash} iterations, 32-byte vault_salt)`,
    clearedOn: 'logout(), tab/window close',
  },
  {
    location: 'IndexedDB',
    key: 'varman_vault (v1 · images)',
    content: 'Decrypted image blobs and metadata cache for fast gallery reloads',
    clearedOn: 'logout() (clearVaultCache), asset delete',
  },
  {
    location: 'sessionStorage',
    key: 'varman_onboarding_dismissed',
    content: 'Boolean string hiding the Dashboard 3-step onboarding card',
    clearedOn: 'Tab close',
  },
  {
    location: 'sessionStorage',
    key: 'varman_upload_logs, varman_guide_*',
    content: 'Legacy UI session keys cleared defensively',
    clearedOn: 'logout()',
  },
];

export const FRONTEND_ROUTE_MAP = [
  { route: '/', component: 'LandingPage', access: 'Public', linkTo: '/', summary: 'Hero simulator, direct signup (#create-account), #modes, #architecture, #privacy, matrix & footer.' },
  { route: '/login, /register, /signup', component: 'AuthPage', access: 'Public', linkTo: '/login', summary: 'Sign In / Create Account tabs with Remember Device and normalized emails.' },
  { route: '/forgot-password', component: 'AuthPage', access: 'Public', linkTo: '/forgot-password', summary: '3-step OTP recovery flow with accurate 503 messaging and vault warning.' },
  { route: '/spec', component: 'EngineSpecPage', access: 'Public', linkTo: '/spec', summary: '150-pair LFW Q50 benchmark table, Phase 2 CPU telemetry, privacy lifecycle & limitations.' },
  { route: '/awcd (/docs)', component: 'AwcdPage (lazy)', access: 'Public', linkTo: '/awcd', summary: 'Interactive AWCD reference pulling directly from src/data/varmanSpec.js.' },
  { route: '/dashboard', component: 'DashboardPage', access: 'Protected', linkTo: null, summary: 'Onboarding card, /api/analytics/summary KPIs, Y-NPR heuristic framing, recent operations.' },
  { route: '/upload', component: 'UploadPage', access: 'Protected', linkTo: null, summary: `${LIMITS.maxUploadMb} MB / ${LIMITS.maxDimensionLabel} upload, capability gating, 409 modal, cancel, vault seal & ImageCompare.` },
  { route: '/gallery', component: 'GalleryPage', access: 'Protected', linkTo: null, summary: 'Vault gallery (SecureImage + IndexedDB), sealed/unsealed badges, search, filter & delete.' },
];

export const CLAIMS_REGISTRY = [
  {
    id: 'C-01',
    claim: `Hard Mode (F5) achieves ${F5_BENCHMARK.meanEvasionLabel} 4-model mean flip (${F5_BENCHMARK.heldOutEvasionLabel} held-out unseen transfer)`,
    status: 'Verified',
    scope: `${F5_BENCHMARK.pairs} genuine LFW pairs (${F5_BENCHMARK.resolution}), real JPEG Q${F5_BENCHMARK.jpegQuality}, ${F5_BENCHMARK.farPercent} (N=${F5_BENCHMARK.farSamples}); unprotected max flip ${F5_BENCHMARK.unprotectedMaxFlipLabel}.`,
    source: 'VARMAN_4.0_RELEASE_AND_CLOSURE_REPORT.md',
  },
  {
    id: 'C-02',
    claim: `F5 preserves ${F5_BENCHMARK.wholeSsim.toFixed(4)} whole-image SSIM and ${F5_BENCHMARK.faceSsim.toFixed(4)} 1.2× face SSIM at ${F5_BENCHMARK.cudaLatencyLabel} / pair`,
    status: 'Verified',
    scope: `Server CUDA GPU only (${F5_BENCHMARK.steps}-step MI-FGSM/PGD, ε=${F5_BENCHMARK.epsLabel}, ${F5_BENCHMARK.maskScale}× feathered ellipse, ${F5_BENCHMARK.diffJpegRange}).`,
    source: 'VARMAN_4.0_RELEASE_AND_CLOSURE_REPORT.md',
  },
  {
    id: 'C-03',
    claim: `Fast Mode runs in ${FAST_MODE_SUMMARY.latencyRangeLabel} with ${FAST_MODE_SUMMARY.ssimRangeLabel} global SSIM`,
    status: 'Heuristic',
    scope: 'Measured across 3 sample portraits (Light/Balanced/Aggressive). Not benchmarked to the F5 LFW biometric evasion standard.',
    source: 'benchmarks/phase2_results.json',
  },
  {
    id: 'C-04',
    claim: 'Y-NPR percentages indicate perceptual disruption heuristic only',
    status: 'Heuristic',
    scope: 'Quantized Y-channel energy ratio; does not represent face-recognition evasion rate.',
    source: 'app/protection/protection_engine.py',
  },
  {
    id: 'C-05',
    claim: `Automated suites pass: ${TEST_SUITE.backendPassed} backend tests, ${TEST_SUITE.hfDeployPassed} HF Deploy (${TEST_SUITE.hfDeploySkipped} skipped)`,
    status: 'Verified',
    scope: `Mocked Brevo/SMTP + in-memory SQLite, includes test_repo_hygiene.py. HF skip reason: ${TEST_SUITE.hfDeploySkipNote}.`,
    source: 'pytest -q (Varman-backend & Varman-HF-Deploy)',
  },
  {
    id: 'C-06',
    claim: `Raw uploads are unlinked after job exit; vault blobs use browser ${VAULT_CRYPTO.cipher}`,
    status: 'Verified',
    scope: `Key derived client-side via ${VAULT_CRYPTO.kdf} (${VAULT_CRYPTO.pbkdf2IterationsLabel} ${VAULT_CRYPTO.hash} iterations); plaintext server copy removed on /vault upload.`,
    source: 'src/utils/cryptoVault.js & backend worker',
  },
  {
    id: 'C-07',
    claim: `Queue bounds (${LIMITS.activeWorkers} active + ${LIMITS.maxQueuePending} pending) and ${LIMITS.maxUploadMb} MB / ${LIMITS.maxDimensionLabel} limits`,
    status: 'Verified',
    scope: `Returns HTTP 429 (Retry-After: ${LIMITS.retryAfterSeconds}s) when saturated; HTTP 409 prevents silent CPU downgrade from Hard Mode.`,
    source: 'app/config.py & /api/capabilities',
  },
  {
    id: 'C-08',
    claim: 'Total or permanent immunity against AI scrapers',
    status: 'Not Claimed',
    scope: 'Varman raises computational friction only; adaptive attackers may defeat perturbations.',
    source: 'AWCD Section 1',
  },
  {
    id: 'C-09',
    claim: 'Biometric evasion benchmarks for CPU Fast Mode',
    status: 'Not Claimed',
    scope: 'Free-tier HF Space runs CPU Fast Mode only and has not been evaluated on the 150-pair LFW Q50 benchmark.',
    source: 'AWCD Section 1 & 4.2',
  },
  {
    id: 'C-10',
    claim: 'Coverage of commercial cloud face APIs or external detectors',
    status: 'Not Claimed',
    scope: 'Not tested against AWS Rekognition, Azure Face, Face++, MTCNN, or RetinaFace.',
    source: 'AWCD Section 1 & 4.3',
  },
];

export const PUBLISHED_LIMITATIONS = [
  'Free-tier Hugging Face Space runs CPU Fast Mode only (Hard Mode F5 requires a server CUDA GPU).',
  'No testing against commercial cloud face APIs (AWS Rekognition, Azure Face, Face++), external detectors (MTCNN/RetinaFace), or adaptive attackers.',
  '10-sample F5 visual review at 100% zoom recorded 5 slight and 5 clear micro-texture ratings.',
  'Images larger than 512×512 px experience non-8 px-aligned context crop phase shift.',
  `Face yaw beyond ${LIMITS.maxYawDegrees}° reduces YuNet 5-point landmark accuracy.`,
  'Ephemeral free Space disk resets across container restarts; forgotten-password resets change the derived vault key and cannot decrypt previously sealed blobs.',
];

export const CONFIG_MATRIX = {
  frontend: [
    {
      item: 'API Base URL',
      key: 'VITE_API_URL (.env.local / Vercel)',
      value: 'Unset → /api',
      notes: 'Normalized by src/api.js to end in /api. Production points to https://shadowkagenou-varman.hf.space.',
    },
    {
      item: 'Dev Proxy',
      key: 'vite.config.js (server.proxy)',
      value: '/api → http://127.0.0.1:8000',
      notes: 'Used by npm run dev (5173) and npm run preview (3000) to avoid CORS/IPv6 delays locally.',
    },
    {
      item: 'SPA Rewrite',
      key: 'vercel.json',
      value: '/(.*) → /index.html',
      notes: 'Supports client-side routes (/spec, /awcd, /docs, /forgot-password, /upload) on Vercel.',
    },
    {
      item: 'Container Build',
      key: 'Dockerfile',
      value: 'node:20-alpine · port 3000',
      notes: 'Runs npm ci, npm run build, and npm run preview -- --host 0.0.0.0 --port 3000.',
    },
    {
      item: 'Package Scripts',
      key: 'package.json',
      value: 'dev, build, lint, check:claims, preview',
      notes: 'React 19.2.5, Vite 8.0.10, React Router 7.18.0, Axios 1.16.0, Lucide React 1.20.0, OGL 1.0.11.',
    },
    {
      item: 'Linting',
      key: 'eslint.config.js',
      value: 'ESLint 10 flat config',
      notes: 'no-unused-vars error (ignores ^React$ and ^_); set-state-in-effect & exhaustive-deps disabled.',
    },
  ],
  backendEnv: [
    {
      key: 'DATABASE_URL',
      defaultValue: 'sqlite+aiosqlite:///./varman.db',
      impact: 'Async DB backend (sqlite+aiosqlite, postgresql+asyncpg, mysql+aiomysql).',
    },
    {
      key: 'JWT_SECRET / JWT_ALGORITHM',
      defaultValue: '"" / HS256',
      impact: 'Signs JWTs (ACCESS_TOKEN_EXPIRE_MINUTES=60) and HMAC-SHA256 OTP hashes.',
    },
    {
      key: 'CORS_ORIGINS',
      defaultValue: 'localhost + varman-frontend.vercel.app',
      impact: 'Must include deployed frontend origin for browser OPTIONS preflight and API calls.',
    },
    {
      key: 'EMAIL_PROVIDER / BREVO_API_KEY / EMAIL_FROM',
      defaultValue: '""',
      impact: 'Brevo HTTPS (443) required on HF Spaces because outbound SMTP ports 25/465/587 are blocked.',
    },
    {
      key: 'SMTP_HOST / PORT / USER / PASSWORD / FROM',
      defaultValue: 'smtp.gmail.com / 587 / ""',
      impact: 'SMTP fallback (SMTP_SSL on 465, STARTTLS otherwise).',
    },
    {
      key: 'APP_ENV / DEV_PRINT_OTP',
      defaultValue: 'production / False',
      impact: 'Production never logs OTPs; unconfigured email returns HTTP 503 "Email service not configured".',
    },
    {
      key: 'REVEAL_UNREGISTERED_EMAIL',
      defaultValue: 'True (false in HF Space)',
      impact: 'Controls uniform 200 / normalized 400 responses vs. detailed dev hints on /forgot-password/*.',
    },
    {
      key: 'MAX_UPLOAD_FILES / BYTES / EXTENSIONS',
      defaultValue: '10 / 15728640 / jpg,jpeg,png,webp',
      impact: 'Enforced on POST /api/images/protect and echoed in UploadPage copy.',
    },
    {
      key: 'DEVICE / DEFAULT_PRESET / CV2 / ONNX_THREADS',
      defaultValue: 'cpu / Balanced / 1 / 1',
      impact: 'Drives /api/capabilities gpu_available flag and Fast Mode execution.',
    },
  ],
  apiRoutes: [
    { method: 'GET', path: '/, /health', caller: 'Ops / checks', purpose: 'Online status ({"status":"ok","service":"varman"})' },
    { method: 'GET', path: '/api/capabilities (/capabilities)', caller: 'UploadPage', purpose: 'Fail-closed GPU/Fast/Hard gating, presets, queue depth' },
    { method: 'POST', path: '/api/auth/register, /api/auth/login', caller: 'AuthContext', purpose: 'Account creation & OAuth2 form login returning JWT + vault_salt' },
    { method: 'GET', path: '/api/auth/me', caller: 'AuthContext', purpose: 'Session hydration (15s AbortController timeout)' },
    { method: 'POST', path: '/api/auth/forgot-password/request', caller: 'AuthPage', purpose: 'Generate & email 6-digit OTP; retire prior unused OTPs' },
    { method: 'POST', path: '/api/auth/forgot-password/verify-otp', caller: 'AuthPage', purpose: 'Non-consuming 6-digit OTP verification (5-attempt lockout)' },
    { method: 'POST', path: '/api/auth/forgot-password/reset', caller: 'AuthPage', purpose: 'Reset bcrypt hash & consume open OTPs' },
    { method: 'DELETE', path: '/api/auth/terminate-account', caller: 'Sidebar', purpose: 'Delete user account & storage directory' },
    { method: 'POST', path: '/api/images/protect', caller: 'UploadPage', purpose: 'Enqueue job (202 accepted, 409 CPU consent, 429 queue full)' },
    { method: 'POST', path: '/api/images/cancel/{image_id}', caller: 'UploadPage', purpose: 'Cooperative job cancellation' },
    { method: 'GET', path: '/api/images/status/{image_id}', caller: 'UploadPage', purpose: 'Poll progress & protection metrics' },
    { method: 'GET', path: '/api/images/list', caller: 'Dashboard, Gallery', purpose: 'List user-scoped assets & seal flags' },
    { method: 'GET', path: '/api/images/download/{image_id}', caller: 'Upload, Gallery, SecureImage', purpose: 'Download plaintext PNG (pre-seal) or encrypted vault blob' },
    { method: 'POST', path: '/api/images/{image_id}/vault', caller: 'UploadPage', purpose: 'Upload browser ciphertext & delete server plaintext PNG' },
    { method: 'DELETE', path: '/api/images/{id}, /api/images/purge-all', caller: 'Gallery, Sidebar', purpose: 'Delete single or all assets' },
    { method: 'GET', path: '/api/analytics/summary', caller: 'DashboardPage', purpose: 'Aggregated SSIM, PSNR, compute time & storage bytes' },
  ],
  deployments: [
    {
      target: 'Varman-frontend → Vercel',
      source: 'main branch (Varman-frontend)',
      notes: 'Auto-deploys to https://varman-frontend.vercel.app. Sync release/v4.0.0 only when intentionally backporting fixes.',
    },
    {
      target: 'Varman-backend → GitHub',
      source: 'main branch (varman-backend)',
      notes: `Authoritative backend source and pytest suite (${TEST_SUITE.backendPassed} passed).`,
    },
    {
      target: 'Varman-HF-Deploy → Hugging Face Space',
      source: 'ShadowKagenou/Varman (cpu-basic)',
      notes: 'Git HTTPS passwords are deprecated; deploy atomically via HfApi().create_commit with Write token and verify RUNNING state.',
    },
  ],
};

export const PRIVACY_LIFECYCLE_STEPS = [
  {
    id: 'upload',
    step: '01',
    label: 'Upload',
    detail: `TLS multipart upload validated server-side (≤${LIMITS.maxUploadMb} MB, ≤${LIMITS.maxDimensionLabel}, ${LIMITS.allowedFormatsLabel}).`,
  },
  {
    id: 'protect',
    step: '02',
    label: 'Protect',
    detail: 'Queued worker runs Fast Mode (CPU ONNX) or Hard Mode F5 (CUDA GPU only; HTTP 409 prevents silent downgrade).',
  },
  {
    id: 'unlink',
    step: '03',
    label: 'os.remove',
    detail: 'Worker immediately unlinks the raw original upload on completion, error, timeout, or cooperative cancel.',
  },
  {
    id: 'seal',
    step: '04',
    label: `${VAULT_CRYPTO.kdf} / ${VAULT_CRYPTO.cipher}`,
    detail: `Browser derives key (${VAULT_CRYPTO.pbkdf2IterationsLabel} ${VAULT_CRYPTO.hash} iters, 32-byte salt) and encrypts with a random ${VAULT_CRYPTO.ivBytes}-byte IV.`,
  },
  {
    id: 'purge',
    step: '05',
    label: 'Server Deletes PNG',
    detail: 'POST /api/images/{id}/vault stores browser ciphertext and deletes the server plaintext PNG copy.',
  },
];
