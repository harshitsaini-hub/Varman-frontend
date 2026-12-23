import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import {
  F5_BENCHMARK,
  FAST_PRESETS,
  TEST_SUITE,
  LIMITS,
  VAULT_CRYPTO,
  VARMAN_VERSION,
} from '../data/varmanSpec';
import {
  Shield,
  CheckCircle2,
  Cpu,
  Activity,
  ArrowLeft,
  Lock,
  FileText,
  BookOpen,
  AlertTriangle,
  Trash2,
  EyeOff,
  Server,
} from 'lucide-react';

const EngineSpecPage = () => {
  const navigate = useNavigate();
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [hash]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <Navbar />

      <main className="flex-grow pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          {/* Top Back Navigation Link */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Landing Page
            </Link>
            <Link
              to="/awcd"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              AWCD Interactive Docs
            </Link>
          </div>

          {/* Hero Banner Header */}
          <div className="max-w-3xl mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-4">
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              Transparency Report, Benchmarks &amp; Privacy Spec ({VARMAN_VERSION})
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
              Inside the <span className="text-emerald-600 font-extrabold">Varman Disruption Engine</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              Varman is an open-source facial privacy system engineered to raise the computational cost for unauthorized face scrapers and deepfake tools. Below are our exact verified test results, calibration thresholds, measured limitations, and how your photos are protected and purged.
            </p>
          </div>

          {/* Key Metric Invariants Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-16">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Hard Mode (F5) Evasion</span>
                <div className="text-3xl font-extrabold text-emerald-600 mt-2 mb-1">{F5_BENCHMARK.meanEvasionLabel} Mean</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Mean evasion flip rate across 4 recognition models (<strong>{F5_BENCHMARK.heldOutEvasionLabel}</strong> on unseen held-out models) across {F5_BENCHMARK.pairs} LFW genuine pairs under real JPEG Q{F5_BENCHMARK.jpegQuality} at {F5_BENCHMARK.farPercent}. Whole-Image SSIM <strong>{F5_BENCHMARK.wholeSsim.toFixed(4)}</strong>, Face SSIM <strong>{F5_BENCHMARK.faceSsim.toFixed(4)}</strong>.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-semibold text-emerald-700 flex items-center justify-between">
                <span>{F5_BENCHMARK.pairs} LFW Pairs · JPEG Q{F5_BENCHMARK.jpegQuality} · {F5_BENCHMARK.farPercent}</span>
                <span>{F5_BENCHMARK.cudaLatencyLabel} / pair (CUDA)</span>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fast Mode (CPU Live Default)</span>
                <div className="text-3xl font-extrabold text-slate-900 mt-2 mb-1">&lt; 1 Second</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Lightweight YuNet landmark micro-warp + Y-DCT perturbation (0.70–1.32s across sample presets). Used on CPU-only cloud hosts. <em>Note: Fast Mode has not been benchmarked to the F5 LFW evasion standard.</em>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-semibold text-slate-700">
                Pure ONNX / OpenCV Heuristic
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Automated Suite &amp; Privacy</span>
                <div className="text-3xl font-extrabold text-slate-900 mt-2 mb-1">{TEST_SUITE.backendPassed} Tests Passing</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Verified auth/OTP hardening (single active code, strict 6-digit validation, async mailer), 1–100 concurrent client queue gating, 409 GPU consent enforcement, {LIMITS.maxDimensionPx} px bounds, original-upload deletion, and repo secret hygiene ({TEST_SUITE.hfDeployPassed} passed, {TEST_SUITE.hfDeploySkipped} skipped on HF Deploy where <code>benchmarks</code> is excluded).
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-semibold text-emerald-700">
                Zero Raw Photo Retention · {VAULT_CRYPTO.cipher} Vault
              </div>
            </div>
          </div>

          {/* ── SECTION 1: AUTHORITATIVE HARD MODE (F5) LFW BENCHMARK ─────────── */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 mb-16 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="max-w-2xl">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Authoritative Hard Mode Benchmark</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 mb-2">
                  150-Pair LFW Evasion &amp; Threshold Calibration (JPEG Q50, 1% FAR)
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Production <code>PasteAwareProtectionEngine</code> evaluated on 150 genuine LFW identity pairs (250×250 px) after real JPEG Q50 compression using cosine similarity on L2-normalized embeddings. Before protection, the unprotected control flipped at most <strong>0.35%</strong> of pairs across Q50–Q95.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">25 PGD Steps</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">ε = 8/255</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">Scale = 1.15×</span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">DiffJPEG Q∈[50,95]</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Recognition Model</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">1% FAR τ (N=1,500)</th>
                    <th className="py-3.5 px-4">Production Flip Rate (Higher = Better)</th>
                    <th className="py-3.5 px-4">Research F5 Reference</th>
                    <th className="py-3.5 px-4">Post-Protection Match (Lower = Better)</th>
                    <th className="py-3.5 px-4">Parity Δ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                  {F5_BENCHMARK.models.map((m) => (
                    <tr key={m.name}>
                      <td className="py-3 px-4 font-bold text-slate-900">{m.fullName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            m.role === 'Surrogate'
                              ? 'bg-purple-50 text-purple-800'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono">{m.tau}</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">{m.flipRate.toFixed(2)}% ({m.flipCounts})</td>
                      <td className="py-3 px-4">{m.refRateLabel}</td>
                      <td className="py-3 px-4">{m.postMatch}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{m.delta}</td>
                    </tr>
                  ))}
                  <tr className="bg-emerald-50/50">
                    <td className="py-3 px-4 font-extrabold text-emerald-950">4-Model Mean</td>
                    <td className="py-3 px-4 text-emerald-900 font-bold">All 4 Models</td>
                    <td className="py-3 px-4 font-mono">—</td>
                    <td className="py-3 px-4 font-extrabold text-emerald-700">{F5_BENCHMARK.meanEvasionLabel}</td>
                    <td className="py-3 px-4 font-bold">{F5_BENCHMARK.researchMeanEvasionLabel}</td>
                    <td className="py-3 px-4 font-bold">{F5_BENCHMARK.meanPostMatchLabel}</td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">{F5_BENCHMARK.meanDeltaLabel}</td>
                  </tr>
                  <tr className="bg-slate-50/80">
                    <td className="py-3 px-4 font-extrabold text-slate-900">Held-Out Mean (Transfer)</td>
                    <td className="py-3 px-4 text-slate-700 font-bold">Unseen Models</td>
                    <td className="py-3 px-4 font-mono">—</td>
                    <td className="py-3 px-4 font-extrabold text-slate-900">{F5_BENCHMARK.heldOutEvasionLabel}</td>
                    <td className="py-3 px-4 font-bold">{F5_BENCHMARK.researchHeldOutLabel}</td>
                    <td className="py-3 px-4 font-bold">{F5_BENCHMARK.heldOutPostMatchLabel}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{F5_BENCHMARK.heldOutDeltaLabel}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-600">Whole-Image SSIM (LFW {F5_BENCHMARK.pairs})</span>
                <span className="font-mono font-bold text-emerald-700">{F5_BENCHMARK.wholeSsim.toFixed(4)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-600">1.2× Face SSIM (LFW {F5_BENCHMARK.pairs})</span>
                <span className="font-mono font-bold text-emerald-700">{F5_BENCHMARK.faceSsim.toFixed(4)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-600">Per-Pair CUDA Latency</span>
                <span className="font-mono font-bold text-slate-900">{F5_BENCHMARK.cudaLatencyLabel}</span>
              </div>
            </div>
          </div>

          {/* ── SECTION 2: PHASE 2 FAST MODE EMPIRICAL TELEMETRY ────────────── */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 mb-16 shadow-sm">
            <div className="max-w-3xl mb-8">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Fast Mode Visual &amp; JPEG Survival Telemetry</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 mb-2">
                Phase 2 CPU Pipeline Measurements
              </h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Measured averages across 3 sample portrait images (<code>test.jpeg</code>, <code>grace_hopper.jpg</code>, <code>astronaut.png</code>) on CPU ONNX across Light, Balanced, and Aggressive Fast Mode presets. These metrics measure visual similarity and un-clamped Y-channel energy retention from <code>benchmarks/phase2_results.json</code> (values &gt;100% reflect quantized energy ratio before the runtime 100% cap), not deep biometric evasion.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Metric</th>
                    <th className="py-3.5 px-4">Light Preset</th>
                    <th className="py-3.5 px-4">Balanced Preset</th>
                    <th className="py-3.5 px-4">Aggressive Preset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Global SSIM</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Light.phase2GlobalSsim.toFixed(4)} ({FAST_PRESETS.Light.phase2CheckLabel})</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Balanced.phase2GlobalSsim.toFixed(4)} ({FAST_PRESETS.Balanced.phase2CheckLabel})</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Aggressive.phase2GlobalSsim.toFixed(4)} ({FAST_PRESETS.Aggressive.phase2CheckLabel})</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Face SSIM (1.2× Crop)</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Light.phase2FaceSsim.toFixed(4)} ({FAST_PRESETS.Light.phase2FaceCheckLabel})</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Balanced.phase2FaceSsim.toFixed(4)} ({FAST_PRESETS.Balanced.phase2FaceCheckLabel})</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">{FAST_PRESETS.Aggressive.phase2FaceSsim.toFixed(4)} ({FAST_PRESETS.Aggressive.phase2FaceCheckLabel})</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">PSNR (dB)</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Light.phase2Psnr.toFixed(2)} dB</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Balanced.phase2Psnr.toFixed(2)} dB</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Aggressive.phase2Psnr.toFixed(2)} dB</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">L∞ (Max Pixel Shift)</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Light.lInf}</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Balanced.lInf}</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Aggressive.lInf}</td>
                  </tr>
                  <tr className="bg-emerald-50/40">
                    <td className="py-3 px-4 font-bold text-emerald-950">Avg Y-NPR (%)</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{FAST_PRESETS.Light.yNprAvg.toFixed(2)}%</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{FAST_PRESETS.Balanced.yNprAvg.toFixed(2)}%</td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{FAST_PRESETS.Aggressive.yNprAvg.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-slate-600 pl-8">↳ Y-NPR (JPEG Q95)</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Light.yNprQ95.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Balanced.yNprQ95.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Aggressive.yNprQ95.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-slate-600 pl-8">↳ Y-NPR (JPEG Q85)</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Light.yNprQ85.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Balanced.yNprQ85.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Aggressive.yNprQ85.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-slate-600 pl-8">↳ Y-NPR (JPEG Q75)</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Light.yNprQ75.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Balanced.yNprQ75.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Aggressive.yNprQ75.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-slate-600 pl-8">↳ Y-NPR (JPEG Q60)</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Light.yNprQ60.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Balanced.yNprQ60.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Aggressive.yNprQ60.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-slate-600 pl-8">↳ Y-NPR (0.75× + Q75)</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Light.yNprScaledQ75.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Balanced.yNprScaledQ75.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-slate-700">{FAST_PRESETS.Aggressive.yNprScaledQ75.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Landmark Shift Δpx</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Light.phase2WarpPx.toFixed(2)} px</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Balanced.phase2WarpPx.toFixed(2)} px</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Aggressive.phase2WarpPx.toFixed(2)} px</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900">Total Pipeline Latency</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Light.phase2LatencyLabel}</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Balanced.phase2LatencyLabel}</td>
                    <td className="py-3 px-4">{FAST_PRESETS.Aggressive.phase2LatencyLabel}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ── SECTION 3: VERIFIED TEST SUITE, CONCURRENCY & VRAM PROFILE ──── */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 mb-16 shadow-sm">
            <div className="max-w-3xl mb-8">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Automated Test Evidence &amp; Resilience</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 mb-2">
                System Reliability, Queue Stress &amp; Hardware Profile
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Verified across the automated backend regression suite, deterministic research parity checks, concurrency queue-boundary tests, and CUDA VRAM profiling.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  Deterministic Parity Check
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>Perturbation cosine similarity: <strong className="text-slate-900">0.999981</strong> (target ≥ 0.999)</li>
                  <li>Mean absolute pixel delta: <strong className="text-slate-900">0.00168</strong> (target ≤ 0.005)</li>
                  <li>Max pixel delta (5-step CUDA): <strong className="text-slate-900">0.0268</strong> (target ≤ 0.05)</li>
                  <li>Mask radii verified: <strong className="text-slate-900">48×57 px</strong> (1.15× scale)</li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Server className="w-4 h-4 text-emerald-600" />
                  Concurrency &amp; Failure Injection
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>Queue stress tested at <strong className="text-slate-900">1, 5, 10, 25, 50 &amp; 100</strong> concurrent clients</li>
                  <li>Bounded admission: <strong className="text-slate-900">1 executing + max 5 pending</strong></li>
                  <li>Excess load rejected cleanly with <strong className="text-slate-900">HTTP 429</strong> (Retry-After: 30)</li>
                  <li>Cooperative cancellation &amp; startup recovery of interrupted jobs</li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Cpu className="w-4 h-4 text-emerald-600" />
                  CUDA VRAM Memory Profile
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>Surrogate weights static: <strong className="text-slate-900">278.4 MB</strong> alloc / 296.0 MB res.</li>
                  <li>250×250 (LFW): <strong className="text-slate-900">396.9 MB</strong> alloc / 424.0 MB res.</li>
                  <li>600×512 (Portrait): <strong className="text-slate-900">421.7 MB</strong> alloc / 456.0 MB res.</li>
                  <li>2000×2000 context: <strong className="text-slate-900">552.0 MB</strong> alloc / 666.0 MB res.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* ── SECTION 4: HONEST SCIENTIFIC & OPERATIONAL LIMITATIONS ───────── */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-8 md:p-10 mb-16">
            <div className="flex items-center gap-2.5 text-amber-900 font-extrabold text-lg mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              Honest Limitations &amp; Test Scope Boundaries
            </div>
            <p className="text-xs text-amber-900/90 mb-5 leading-relaxed max-w-3xl">
              To keep expectations accurate, we publish what our testing did <em>not</em> cover alongside what passed:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-amber-950">
              <div className="bg-white/80 border border-amber-200/80 rounded-2xl p-4 space-y-1.5">
                <div className="font-bold">1. Live Cloud Space Runs CPU Fast Mode</div>
                <p className="text-slate-700 leading-relaxed">
                  Our free-tier Hugging Face Space runs on CPU-only hardware, so Hard Mode (F5) is blocked with <code>HTTP 409</code> unless you consent to Fast Mode fallback. Fast Mode is a lightweight heuristic and has not been evaluated for LFW evasion rates.
                </p>
              </div>
              <div className="bg-white/80 border border-amber-200/80 rounded-2xl p-4 space-y-1.5">
                <div className="font-bold">2. No Commercial Cloud API or Adaptive Attacker Tests</div>
                <p className="text-slate-700 leading-relaxed">
                  Hard Mode was benchmarked on 4 CNN models (FaceNet, ArcFace, SFace, MobileFaceNet) at N=150 LFW pairs and JPEG Q50. No tests were run against AWS Rekognition, Azure Face, Face++, external detectors (MTCNN/RetinaFace), or adaptive attackers.
                </p>
              </div>
              <div className="bg-white/80 border border-amber-200/80 rounded-2xl p-4 space-y-1.5">
                <div className="font-bold">3. Visible Micro-Texture on 100% Zoom</div>
                <p className="text-slate-700 leading-relaxed">
                  In a 10-sample human visual review at 100% zoom, Preset F5 was rated 5 &ldquo;slight&rdquo; and 5 &ldquo;clear.&rdquo; Despite high global SSIM (&gt;0.97), subtle grain can be spotted on close inspection.
                </p>
              </div>
              <div className="bg-white/80 border border-amber-200/80 rounded-2xl p-4 space-y-1.5">
                <div className="font-bold">4. High-Res Block Phase Shift &amp; Extreme Angles</div>
                <p className="text-slate-700 leading-relaxed">
                  Images above 512×512 use a 2.5× landmark context crop whose coordinates are not 8-pixel aligned (causing an 8×8 JPEG grid phase shift). Faces rotated &gt;45° yaw or heavily occluded reduce landmark accuracy.
                </p>
              </div>
            </div>
          </div>

          {/* ── SECTION 5: PRIVACY & ZERO-RETENTION ARCHITECTURE ────────────── */}
          <div id="privacy" className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 mb-16 shadow-sm">
            <div className="max-w-3xl mb-8">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Data Privacy &amp; Zero-Retention Spec</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 mb-2">
                How Your Personal Photos &amp; Data Are Protected
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Varman is built to protect your likeness without turning into a biometric database. Here is the exact lifecycle of every uploaded photo in our shipped code:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Trash2 className="w-4 h-4 text-emerald-600" />
                  1. Immediate Deletion of Original Uploads
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your unmodified original photo is stored only while the worker runs protection. On completion, failure, timeout, or cancellation, the backend immediately unlinks the original file from disk (<code>os.remove</code>) and clears <code>original_path</code> in the database.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  2. Client-Side AES-256-GCM Zero-Knowledge Vault
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  When you sign in, your browser derives a 256-bit AES-GCM key locally from your password + per-user 32-byte salt using <strong>PBKDF2 (600,000 SHA-256 iterations)</strong>. After protection finishes, your browser encrypts the protected photo with a random 12-byte IV, uploads only the ciphertext to <code>/vault</code>, and the server deletes the plaintext PNG copy. Your key never leaves your browser.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  3. User-Scoped Isolation &amp; Upload Bounds
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every image is isolated under your authenticated user UUID and guarded by JWT Bearer verification (unauthorized requests return <code>404</code> to avoid resource enumeration). Uploads enforce strict JPEG/PNG/WebP header verification, 15 MB size limits, and 4,096 px / 16.7 MP bounds.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <EyeOff className="w-4 h-4 text-emerald-600" />
                  4. Instant Deletion, Sign-Out Wipe &amp; Caveats
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  You can delete individual assets or purge everything from your Asset Vault, or terminate your account completely. Signing out wipes your local browser vault key and IndexedDB image cache. <em>Note: Resetting a forgotten password changes the derived vault key, making previously sealed vault images unreadable; free-tier Space storage is also ephemeral across container restarts.</em>
                </p>
              </div>
            </div>
          </div>

          {/* ── SECTION 6: THE 4 PIPELINE STAGES (Deep Dive) ────────────────── */}
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 mb-16 shadow-sm">
            <div className="max-w-2xl mb-10">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Fast Mode Pipeline Flow</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                The 4 Locked Protection Stages
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                    01
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">YuNet Face &amp; Landmark Detection</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Uses the official OpenCV YuNet ONNX model to extract <span className="text-emerald-600 font-semibold">5 exact landmark points</span> (Right Eye, Left Eye, Nose Tip, Right Mouth Corner, Left Mouth Corner). If no face is initially detected, a conditional multi-scale pass tries 0.75× and 1.25× resizing.
                </p>
                <div className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
                  ✓ Zero Haar Cascades · Zero Synthetic Landmarks
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                    02
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">Relative Soft-Masked Landmark Warp</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Calculates displacement vector scaled proportionally to face width (<span className="text-emerald-600 font-semibold">warp_scale × face_width</span>). Applies smooth 2D Gaussian falloff around landmark locations so spatial shifts transition seamlessly into the surrounding skin.
                </p>
                <div className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
                  ✓ Soft Gaussian Falloff · Scale-Relative Displacement
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                    03
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">Y-Channel Mid-Frequency DCT Perturbation</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Converts image to YCrCb color space and performs 8×8 Discrete Cosine Transform (DCT) block decomposition on the <span className="text-emerald-600 font-semibold">Luminance (Y) channel only</span>. Injects mid-frequency spatial coefficient perturbations with an alternating sign pattern.
                </p>
                <div className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
                  ✓ High-Frequency Retained · Chroma Unaltered
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                    04
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">Adaptive Quality Guardrail Loop</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Measures <span className="text-emerald-600 font-semibold">Global SSIM</span> and <span className="text-emerald-600 font-semibold">1.2× Expanded Face SSIM</span>. If quality falls below runtime preset targets (Light: {FAST_PRESETS.Light.targetSsim.toFixed(2)}, Balanced: {FAST_PRESETS.Balanced.targetSsim.toFixed(2)}, Aggressive: {FAST_PRESETS.Aggressive.targetSsim.toFixed(2)}), attenuation is stepped down (<code>factor *= 0.85</code>) and candidate is re-generated from original.
                </p>
                <div className="text-[11px] font-bold text-emerald-600 pt-2 border-t border-slate-200">
                  ✓ Re-generates Candidates · Never Swallows Distortion
                </div>
              </div>
            </div>
          </div>

          {/* CTA Banner */}
          <div className="bg-slate-900 text-white rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
            <div className="max-w-xl">
              <h3 className="text-2xl font-extrabold text-white mb-2">Ready to test Varman on your images?</h3>
              <p className="text-slate-300 text-xs leading-relaxed">
                Upload a portrait photo to run face landmark detection, Y-channel DCT perturbation, guardrail validation, and automatic zero-knowledge vault sealing.
              </p>
            </div>
            <button
              onClick={() => navigate('/upload')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-7 py-3.5 rounded-xl transition-all shadow-md text-sm whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Protect an Image
            </button>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>VARMAN · Practical Anti-Scraping Image Protection</div>
          <div>CPU ONNX Engine · Open Source Architecture</div>
        </div>
      </footer>
    </div>
  );
};

export default EngineSpecPage;
