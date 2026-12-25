/**
 * Varman Frontend — Automated Claims, Spec Parity & Hygiene Guardrail
 *
 * Run via: npm run check:claims
 *
 * Verifies:
 *   1. Mathematical invariants inside src/data/varmanSpec.js.
 *   2. Required imports from src/data/varmanSpec.js in core UI pages/simulator.
 *   3. Absence of banned overclaims, stale test counts, or outdated metric strings.
 *   4. Absence of accidental secrets, personal emails, bcrypt hashes, or local paths.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLAIMS_REGISTRY,
  CONFIG_MATRIX,
  F5_BENCHMARK,
  FAST_MODE_SUMMARY,
  FAST_PRESETS,
  FAST_PRESET_LIST,
  LIMITS,
  PRIVACY_LIFECYCLE_STEPS,
  SIMULATION_STAGES,
  SIMULATOR_CALIBRATION,
  TEST_SUITE,
  VAULT_CRYPTO,
} from '../src/data/varmanSpec.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const TEXT_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.md', '.html', '.css', '.json']);
const ALLOWED_EMAIL_DOMAINS = new Set([
  'example.com',
  'varman.ai',
  'users.noreply.github.com',
]);

const SPEC_CONSUMERS = [
  'src/components/HeroDemoCard.jsx',
  'src/pages/LandingPage.jsx',
  'src/pages/EngineSpecPage.jsx',
  'src/pages/AwcdPage.jsx',
  'src/pages/UploadPage.jsx',
  'src/pages/DashboardPage.jsx',
];

const BANNED_UI_PATTERNS = [
  {
    name: 'absolute safety overclaim',
    regex: /\b100%\s+(?:safe|secure|protected|private|immune|unbreakable|effective|guaranteed)\b/i,
  },
  { name: 'guarantee overclaim', regex: /\bguaranteed\b/i },
  { name: 'unbreakable overclaim', regex: /\bunbreakable\b/i },
  { name: 'bulletproof overclaim', regex: /\bbulletproof\b/i },
  {
    name: 'permanent protection overclaim',
    regex: /\bpermanently\s+(?:block|stop|prevent|immune)\b/i,
  },
  { name: 'stale Y-NPR 93-137% claim', regex: /Y-NPR\s+93[–-]137%/i },
  { name: 'removed HeroDemoCard fake blocker message', regex: /AI Scraper Blocked/i },
  { name: 'removed HeroDemoCard fake Y-NPR formula', regex: /\bcalculatedYNPR\b/ },
  {
    name: 'stale Balanced 0.92 runtime guardrail target',
    regex: /Light:\s*0\.95,\s*Balanced:\s*0\.92,\s*Aggressive:\s*0\.90/,
  },
];

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const BREVO_KEY_REGEX = /\bxkeysib-[A-Za-z0-9_-]{16,}\b/;
const HF_TOKEN_REGEX = /\bhf_[A-Za-z0-9]{10,}\b/;
const BCRYPT_REGEX = /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/;
const LOCAL_PATH_REGEX = /(?:C:[\\/]Users[\\/]|D:[\\/]JavaProjects[\\/])/i;
const TESTS_PASSING_REGEX = /\b(\d+)\s+Tests\s+Passing\b/gi;
const STALE_DOC_PATTERNS = [
  { name: 'stale Y-NPR 93-137% claim', regex: /Y-NPR\s+93[–-]137%/i },
  {
    name: 'stale Balanced 0.92 runtime guardrail target',
    regex: /Light:\s*0\.95,\s*Balanced:\s*0\.92,\s*Aggressive:\s*0\.90/,
  },
];

const errors = [];

function fail(scope, message) {
  errors.push(`[${scope}] ${message}`);
}

function collectFiles(relTarget) {
  const full = path.join(ROOT, relTarget);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];

  const found = [];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const child = path.join(full, entry.name);
    if (entry.isDirectory()) {
      found.push(...collectFiles(path.relative(ROOT, child)));
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      found.push(child);
    }
  }
  return found;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).replaceAll('\\', '/');
}

function checkSpecInvariants() {
  const expectedNames = ['Light', 'Balanced', 'Aggressive'];
  const actualNames = FAST_PRESET_LIST.map((p) => p.name);
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames)) {
    fail('spec', `FAST_PRESET_LIST names ${JSON.stringify(actualNames)} != ${JSON.stringify(expectedNames)}`);
  }

  for (const preset of FAST_PRESET_LIST) {
    if (FAST_PRESETS[preset.name] !== preset) {
      fail('spec', `FAST_PRESETS.${preset.name} reference mismatch with FAST_PRESET_LIST`);
    }
    if (!(preset.targetSsim > 0 && preset.targetSsim <= 1)) {
      fail('spec', `Invalid targetSsim for ${preset.name}: ${preset.targetSsim}`);
    }
    if (!(preset.phase2GlobalSsim > 0 && preset.phase2GlobalSsim <= 1)) {
      fail('spec', `Invalid phase2GlobalSsim for ${preset.name}: ${preset.phase2GlobalSsim}`);
    }
    if (!(preset.phase2FaceSsim > 0 && preset.phase2FaceSsim <= 1)) {
      fail('spec', `Invalid phase2FaceSsim for ${preset.name}: ${preset.phase2FaceSsim}`);
    }
    if (!(preset.phase2Psnr > 20)) {
      fail('spec', `Unexpected phase2Psnr for ${preset.name}: ${preset.phase2Psnr}`);
    }
  }

  if (FAST_MODE_SUMMARY.minLatencyMs !== FAST_PRESETS.Light.phase2LatencyMs) {
    fail('spec', 'FAST_MODE_SUMMARY.minLatencyMs diverges from Light latency');
  }
  if (FAST_MODE_SUMMARY.maxLatencyMs !== FAST_PRESETS.Aggressive.phase2LatencyMs) {
    fail('spec', 'FAST_MODE_SUMMARY.maxLatencyMs diverges from Aggressive latency');
  }

  if (F5_BENCHMARK.models.length !== 4) {
    fail('spec', `Expected 4 F5 benchmark models, got ${F5_BENCHMARK.models.length}`);
  } else {
    const meanAll =
      F5_BENCHMARK.models.reduce((sum, m) => sum + m.flipRate, 0) / F5_BENCHMARK.models.length;
    if (Math.abs(meanAll - F5_BENCHMARK.meanEvasion) > 0.01) {
      fail(
        'spec',
        `F5 meanEvasion (${F5_BENCHMARK.meanEvasion}) diverges from model average (${meanAll.toFixed(4)})`
      );
    }

    const heldOut = F5_BENCHMARK.models.filter((m) => m.role === 'Held-Out');
    const surrogates = F5_BENCHMARK.models.filter((m) => m.role === 'Surrogate');
    if (heldOut.length !== 2 || surrogates.length !== 2) {
      fail('spec', `Expected 2 Surrogate and 2 Held-Out models, got ${surrogates.length}/${heldOut.length}`);
    } else {
      const meanHeldOut = heldOut.reduce((sum, m) => sum + m.flipRate, 0) / heldOut.length;
      if (Math.abs(meanHeldOut - F5_BENCHMARK.heldOutEvasion) > 0.01) {
        fail(
          'spec',
          `F5 heldOutEvasion (${F5_BENCHMARK.heldOutEvasion}) diverges from Held-Out average (${meanHeldOut.toFixed(4)})`
        );
      }
    }
  }

  if (!(F5_BENCHMARK.wholeSsim > 0 && F5_BENCHMARK.wholeSsim <= 1)) {
    fail('spec', `Invalid F5 wholeSsim: ${F5_BENCHMARK.wholeSsim}`);
  }
  if (!(F5_BENCHMARK.faceSsim > 0 && F5_BENCHMARK.faceSsim <= 1)) {
    fail('spec', `Invalid F5 faceSsim: ${F5_BENCHMARK.faceSsim}`);
  }
  if (!(TEST_SUITE.backendPassed > 0 && TEST_SUITE.hfDeployPassed > 0)) {
    fail('spec', 'TEST_SUITE passed counts must be positive integers');
  }
  if (!(VAULT_CRYPTO.pbkdf2Iterations >= 600_000)) {
    fail('spec', `Unexpected PBKDF2 iterations: ${VAULT_CRYPTO.pbkdf2Iterations}`);
  }
  if (!(LIMITS.maxUploadMb > 0 && LIMITS.maxDimensionPx > 0)) {
    fail('spec', 'LIMITS upload size and dimension bounds must be positive');
  }
  if (!(Array.isArray(CLAIMS_REGISTRY) && CLAIMS_REGISTRY.length > 0)) {
    fail('spec', 'CLAIMS_REGISTRY must be a non-empty array');
  }
  if (!(CONFIG_MATRIX && Array.isArray(CONFIG_MATRIX.apiRoutes) && CONFIG_MATRIX.apiRoutes.length > 0)) {
    fail('spec', 'CONFIG_MATRIX.apiRoutes must be a non-empty array');
  }
  if (
    !SIMULATOR_CALIBRATION ||
    SIMULATOR_CALIBRATION.scanStagesMs.length !== SIMULATION_STAGES.fast.length ||
    SIMULATOR_CALIBRATION.scanStagesMs.length !== SIMULATION_STAGES.hard.length
  ) {
    fail('spec', 'SIMULATOR_CALIBRATION.scanStagesMs length must match SIMULATION_STAGES fast/hard lists');
  }
  if (!(Array.isArray(PRIVACY_LIFECYCLE_STEPS) && PRIVACY_LIFECYCLE_STEPS.length === 5)) {
    fail('spec', 'PRIVACY_LIFECYCLE_STEPS must contain exactly 5 steps');
  }
}

function checkSpecConsumers() {
  for (const consumerRel of SPEC_CONSUMERS) {
    const full = path.join(ROOT, consumerRel);
    if (!fs.existsSync(full)) {
      fail('consumer', `Missing required consumer file: ${consumerRel}`);
      continue;
    }
    const text = fs.readFileSync(full, 'utf8');
    if (!/from\s+['"]\.\.\/data\/varmanSpec['"]/.test(text)) {
      fail('consumer', `${consumerRel} does not import from ../data/varmanSpec`);
    }
  }
}

function checkHygiene(fileRel, text) {
  if (BREVO_KEY_REGEX.test(text)) {
    fail('hygiene', `${fileRel}: possible Brevo API key detected`);
  }
  if (HF_TOKEN_REGEX.test(text)) {
    fail('hygiene', `${fileRel}: possible Hugging Face token detected`);
  }
  if (BCRYPT_REGEX.test(text)) {
    fail('hygiene', `${fileRel}: possible bcrypt password hash detected`);
  }
  if (LOCAL_PATH_REGEX.test(text)) {
    fail('hygiene', `${fileRel}: hardcoded local workstation path detected`);
  }
  for (const match of text.matchAll(EMAIL_REGEX)) {
    const domain = match[1].toLowerCase();
    const allowed = [...ALLOWED_EMAIL_DOMAINS].some(
      (d) => domain === d || domain.endsWith(`.${d}`)
    );
    if (!allowed) {
      fail('hygiene', `${fileRel}: unauthorized email domain "***@${domain}"`);
    }
  }
}

function checkFileClaims(fileRel, text, isUiOrReadme) {
  const lines = text.split(/\r?\n/);
  const patterns = isUiOrReadme ? BANNED_UI_PATTERNS : STALE_DOC_PATTERNS;

  lines.forEach((line, idx) => {
    for (const rule of patterns) {
      if (rule.regex.test(line)) {
        fail('claims', `${fileRel}:${idx + 1} matched ${rule.name}`);
      }
    }
    if (isUiOrReadme) {
      for (const match of line.matchAll(TESTS_PASSING_REGEX)) {
        const count = Number(match[1]);
        if (count !== TEST_SUITE.backendPassed) {
          fail(
            'claims',
            `${fileRel}:${idx + 1} reports "${match[0]}" (expected ${TEST_SUITE.backendPassed} from varmanSpec.js)`
          );
        }
      }
    }
  });
}

function run() {
  checkSpecInvariants();
  checkSpecConsumers();

  const uiAndReadmeFiles = [
    ...collectFiles('src'),
    ...collectFiles('index.html'),
    ...collectFiles('README.md'),
  ];
  const docFiles = collectFiles('docs');

  for (const filePath of uiAndReadmeFiles) {
    const fileRel = rel(filePath);
    const text = fs.readFileSync(filePath, 'utf8');
    checkFileClaims(fileRel, text, true);
    checkHygiene(fileRel, text);
  }

  for (const filePath of docFiles) {
    const fileRel = rel(filePath);
    const text = fs.readFileSync(filePath, 'utf8');
    checkFileClaims(fileRel, text, false);
    checkHygiene(fileRel, text);
  }

  const totalChecked = uiAndReadmeFiles.length + docFiles.length;
  if (errors.length > 0) {
    console.error(`\ncheck:claims FAILED (${errors.length} issue(s) across ${totalChecked} files):\n`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `check:claims PASSED — ${totalChecked} files scanned, ${SPEC_CONSUMERS.length} spec consumers verified, F5 means (${F5_BENCHMARK.meanEvasionLabel} / ${F5_BENCHMARK.heldOutEvasionLabel}) consistent, zero banned claims or hygiene violations.`
  );
}

run();
