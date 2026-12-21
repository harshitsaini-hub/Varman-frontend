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
