import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import {
  BROWSER_STORAGE_MAP,
  CLAIMS_REGISTRY,
  CONFIG_MATRIX,
  F5_BENCHMARK,
  FAST_MODE_SUMMARY,
  FAST_PRESETS,
  FAST_PRESET_LIST,
  FRONTEND_ROUTE_MAP,
  LIMITS,
  PROJECT_ENDPOINTS,
  PUBLISHED_LIMITATIONS,
  SIMULATION_STAGES,
  SIMULATOR_CALIBRATION,
  TEST_SUITE,
  VARMAN_VERSION,
  VAULT_CRYPTO,
  WORKING_FLOWS,
} from '../data/varmanSpec';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  GitBranch,
  Layers,
  Lock,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sliders,
  XCircle,
} from 'lucide-react';

const TABS = [
  { id: 'flow', label: 'Working Flow', icon: GitBranch },
  { id: 'claims', label: 'Claims Registry', icon: ShieldCheck },
  { id: 'config', label: 'Config Matrix', icon: Settings },
  { id: 'simulator', label: 'Simulator Calibration', icon: Sliders },
];

const CLAIM_FILTERS = ['All', 'Verified', 'Heuristic', 'Not Claimed'];
const CONFIG_FILTERS = ['All', 'Frontend', 'Backend Env', 'API Contract', 'Deployments'];

const STATUS_BADGE = {
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Heuristic: 'bg-amber-50 text-amber-800 border-amber-200',
  'Not Claimed': 'bg-rose-50 text-rose-800 border-rose-200',
};

const METHOD_BADGE = {
  GET: 'bg-sky-50 text-sky-800 border-sky-200',
  POST: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DELETE: 'bg-rose-50 text-rose-800 border-rose-200',
};

function levelToPresetName(level) {
  if (level < 34) return 'Light';
  if (level > 67) return 'Aggressive';
  return 'Balanced';
}

function interpolateCalibration(level) {
  const clamped = Math.max(0, Math.min(100, level));
  const [light, balanced, aggressive] = FAST_PRESET_LIST;

  if (clamped <= light.simLevel) {
    const t = clamped / light.simLevel;
    return {
      globalSsim: (0.996 - t * (0.996 - light.phase2GlobalSsim)).toFixed(3),
      faceSsim: (0.994 - t * (0.994 - light.phase2FaceSsim)).toFixed(3),
      psnr: (45.0 - t * (45.0 - light.phase2Psnr)).toFixed(2),
      latencyMs: Math.round(520 + t * (light.phase2LatencyMs - 520)),
      warpPct: (t * light.warpPct).toFixed(1),
      dctStrength: (t * light.dctStrength).toFixed(1),
    };
  }

  let a;
  let b;
  let t;
  if (clamped <= balanced.simLevel) {
    a = light;
    b = balanced;
    t = (clamped - light.simLevel) / (balanced.simLevel - light.simLevel);
  } else {
    a = balanced;
    b = aggressive;
    t = (clamped - balanced.simLevel) / (aggressive.simLevel - balanced.simLevel);
  }

  return {
    globalSsim: (a.phase2GlobalSsim + t * (b.phase2GlobalSsim - a.phase2GlobalSsim)).toFixed(3),
    faceSsim: (a.phase2FaceSsim + t * (b.phase2FaceSsim - a.phase2FaceSsim)).toFixed(3),
    psnr: (a.phase2Psnr + t * (b.phase2Psnr - a.phase2Psnr)).toFixed(2),
    latencyMs: Math.round(a.phase2LatencyMs + t * (b.phase2LatencyMs - a.phase2LatencyMs)),
    warpPct: (a.warpPct + t * (b.warpPct - a.warpPct)).toFixed(1),
    dctStrength: (a.dctStrength + t * (b.dctStrength - a.dctStrength)).toFixed(1),
  };
}

const AwcdPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === rawTab) ? rawTab : 'flow';

  const [selectedFlowId, setSelectedFlowId] = useState(WORKING_FLOWS[0].id);
  const [claimFilter, setClaimFilter] = useState('All');
  const [claimQuery, setClaimQuery] = useState('');
  const [configFilter, setConfigFilter] = useState('All');
  const [configQuery, setConfigQuery] = useState('');
  const [simLevel, setSimLevel] = useState(FAST_PRESETS.Balanced.simLevel);
  const [stageMode, setStageMode] = useState('fast');

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab(TABS[0].id);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveTab(TABS[TABS.length - 1].id);
    }
  };

  const selectedFlow = WORKING_FLOWS.find((f) => f.id === selectedFlowId) || WORKING_FLOWS[0];

  const filteredClaims = useMemo(() => {
    const q = claimQuery.trim().toLowerCase();
    return CLAIMS_REGISTRY.filter((entry) => {
      if (claimFilter !== 'All' && entry.status !== claimFilter) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.claim.toLowerCase().includes(q) ||
        entry.scope.toLowerCase().includes(q) ||
        entry.source.toLowerCase().includes(q)
      );
    });
  }, [claimFilter, claimQuery]);

  const filteredFrontendConfig = useMemo(() => {
    const q = configQuery.trim().toLowerCase();
    if (!q) return CONFIG_MATRIX.frontend;
    return CONFIG_MATRIX.frontend.filter(
      (r) =>
        r.item.toLowerCase().includes(q) ||
        r.key.toLowerCase().includes(q) ||
        r.value.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
    );
  }, [configQuery]);

  const filteredBackendEnv = useMemo(() => {
    const q = configQuery.trim().toLowerCase();
    if (!q) return CONFIG_MATRIX.backendEnv;
    return CONFIG_MATRIX.backendEnv.filter(
      (r) =>
        r.key.toLowerCase().includes(q) ||
        r.defaultValue.toLowerCase().includes(q) ||
        r.impact.toLowerCase().includes(q)
    );
  }, [configQuery]);

  const filteredApiRoutes = useMemo(() => {
    const q = configQuery.trim().toLowerCase();
    if (!q) return CONFIG_MATRIX.apiRoutes;
    return CONFIG_MATRIX.apiRoutes.filter(
      (r) =>
        r.method.toLowerCase().includes(q) ||
        r.path.toLowerCase().includes(q) ||
        r.caller.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q)
    );
  }, [configQuery]);

  const filteredDeployments = useMemo(() => {
    const q = configQuery.trim().toLowerCase();
    if (!q) return CONFIG_MATRIX.deployments;
    return CONFIG_MATRIX.deployments.filter(
      (r) =>
        r.target.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
    );
  }, [configQuery]);

  const presetName = levelToPresetName(simLevel);
  const calibrated = useMemo(() => interpolateCalibration(simLevel), [simLevel]);
  const activeStageList = SIMULATION_STAGES[stageMode];

  const claimCounts = useMemo(() => {
    const counts = { Verified: 0, Heuristic: 0, 'Not Claimed': 0 };
    for (const c of CLAIMS_REGISTRY) counts[c.status] += 1;
    return counts;
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <Navbar />

      <main className="flex-grow pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          {/* Top Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Landing Page
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/spec"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition-colors"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                Engine &amp; Privacy Spec
              </Link>
              <a
                href={PROJECT_ENDPOINTS.awcdMarkdownUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                docs/AWCD.md
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>
          </div>

          {/* Page Header */}
          <header className="max-w-4xl mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-4">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              Application Working &amp; Config Details · {VARMAN_VERSION}
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
              Varman <span className="text-emerald-600">AWCD</span> Interactive Reference
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Live, code-backed documentation rendered directly from{' '}
              <code className="text-sm font-mono bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-800">
                src/data/varmanSpec.js
              </code>{' '}
              — mirroring{' '}
              <code className="text-sm font-mono bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-800">
                docs/AWCD.md
              </code>{' '}
              and checked by{' '}
              <code className="text-sm font-mono bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-800">
                npm run check:claims
              </code>
              .
            </p>
          </header>

          {/* Compact Single-Source KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                F5 Mean Evasion (Q50)
              </span>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1.5">
                {F5_BENCHMARK.meanEvasionLabel}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {F5_BENCHMARK.heldOutEvasionLabel} held-out · {F5_BENCHMARK.pairs} LFW pairs · CUDA
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Fast Mode (CPU Live)
              </span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
                {FAST_MODE_SUMMARY.latencyRangeLabel}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                SSIM {FAST_MODE_SUMMARY.ssimRangeLabel} · {FAST_MODE_SUMMARY.disclaimer}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Automated Tests
              </span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
                {TEST_SUITE.backendPassed} Passed
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                HF Deploy: {TEST_SUITE.hfDeployPassed} passed, {TEST_SUITE.hfDeploySkipped} skipped
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Zero-Knowledge Vault
              </span>
              <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
                {VAULT_CRYPTO.cipher}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {VAULT_CRYPTO.kdf} · {VAULT_CRYPTO.pbkdf2IterationsLabel} {VAULT_CRYPTO.hash} iters
              </p>
            </div>
          </section>

          {/* Interactive Tablist */}
          <div
            role="tablist"
            aria-label="AWCD sections"
            className="flex flex-wrap gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-sm mb-8"
          >
            {TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`awcd-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`awcd-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ── TAB 1: WORKING FLOW ───────────────────────────────────────── */}
          {activeTab === 'flow' && (
            <section
              id="awcd-panel-flow"
              role="tabpanel"
              aria-labelledby="awcd-tab-flow"
              className="space-y-8"
            >
              {/* Runtime Summary Strip */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                      End-to-End Pipelines
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                      Trace How Requests, Keys &amp; Images Move
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {WORKING_FLOWS.map((flow) => (
                      <button
                        key={flow.id}
                        type="button"
                        onClick={() => setSelectedFlowId(flow.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          selectedFlowId === flow.id
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {flow.id === 'auth-otp'
                          ? 'Auth & OTP'
                          : flow.id === 'protection-pipeline'
                            ? 'Protection & 409 Gate'
                            : 'Vault & Purge'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 mb-6">
                  <h3 className="text-sm font-extrabold text-slate-900">{selectedFlow.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{selectedFlow.summary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {selectedFlow.steps.map((step) => (
                    <div
                      key={step.stage}
                      className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col gap-2.5 shadow-sm"
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                        {step.stage}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{step.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Browser Storage Map */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <Database className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Client-Side Storage Map
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Key / Store</th>
                        <th className="py-3 px-4">Stored Content</th>
                        <th className="py-3 px-4">Cleared On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {BROWSER_STORAGE_MAP.map((row) => (
                        <tr key={row.key}>
                          <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            {row.location}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-emerald-800 whitespace-nowrap">
                            {row.key}
                          </td>
                          <td className="py-3 px-4 leading-relaxed">{row.content}</td>
                          <td className="py-3 px-4 text-slate-600">{row.clearedOn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-500 mt-4">
                  Wire format: <code className="font-mono text-slate-700">[12-byte random IV] + [{VAULT_CRYPTO.cipher} ciphertext + 16-byte auth tag]</code>.
                  Resetting a forgotten password preserves <code className="font-mono text-slate-700">vault_salt</code> but changes the derived key, so previously sealed blobs require the old password.
                </p>
              </div>

              {/* Frontend Route Map */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <Layers className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">Frontend Route Map</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Route</th>
                        <th className="py-3 px-4">Component</th>
                        <th className="py-3 px-4">Access</th>
                        <th className="py-3 px-4">Responsibilities</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {FRONTEND_ROUTE_MAP.map((row) => (
                        <tr key={row.route}>
                          <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                            {row.linkTo ? (
                              <Link
                                to={row.linkTo}
                                className="font-semibold text-emerald-700 hover:underline underline-offset-2"
                              >
                                {row.route}
                              </Link>
                            ) : (
                              <span className="font-semibold text-slate-900">{row.route}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                            {row.component}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                row.access === 'Public'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {row.access}
                            </span>
                          </td>
                          <td className="py-3 px-4 leading-relaxed">{row.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ── TAB 2: CLAIMS REGISTRY ────────────────────────────────────── */}
          {activeTab === 'claims' && (
            <section
              id="awcd-panel-claims"
              role="tabpanel"
              aria-labelledby="awcd-tab-claims"
              className="space-y-8"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                      Honest Boundaries &amp; Evidence
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                      Claims Registry ({filteredClaims.length} of {CLAIMS_REGISTRY.length})
                    </h2>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={claimQuery}
                        onChange={(e) => setClaimQuery(e.target.value)}
                        placeholder="Search claims or source..."
                        aria-label="Search claims registry"
                        className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white w-full sm:w-56"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CLAIM_FILTERS.map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setClaimFilter(status)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                            claimFilter === status
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {status}
                          {status !== 'All' ? ` (${claimCounts[status]})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Claim</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Scope &amp; Conditions</th>
                        <th className="py-3 px-4">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredClaims.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500">
                            No claims match that filter.
                          </td>
                        </tr>
                      ) : (
                        filteredClaims.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-3 px-4 font-mono text-[11px] font-bold text-slate-500 whitespace-nowrap">
                              {entry.id}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900 min-w-[220px]">
                              {entry.claim}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[entry.status]}`}
                              >
                                {entry.status === 'Verified' && <CheckCircle2 className="w-3 h-3" />}
                                {entry.status === 'Heuristic' && <AlertTriangle className="w-3 h-3" />}
                                {entry.status === 'Not Claimed' && <XCircle className="w-3 h-3" />}
                                {entry.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 leading-relaxed min-w-[240px]">
                              {entry.scope}
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                              {entry.source}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Live Benchmark Tables */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                        Hard Mode · F5 (CUDA)
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                        {F5_BENCHMARK.pairs}-Pair LFW Q{F5_BENCHMARK.jpegQuality} ({F5_BENCHMARK.farPercent})
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-700">
                      {F5_BENCHMARK.cudaLatencyLabel}/pair
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                          <th className="py-2.5 px-3">Model</th>
                          <th className="py-2.5 px-3">Role</th>
                          <th className="py-2.5 px-3 text-right">τ</th>
                          <th className="py-2.5 px-3 text-right">Flip</th>
                          <th className="py-2.5 px-3 text-right">Ref</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {F5_BENCHMARK.models.map((m) => (
                          <tr key={m.name}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{m.name}</td>
                            <td className="py-2.5 px-3 text-slate-600">{m.role}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{m.tau}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                              {m.flipRate.toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-500 font-mono text-[11px]">
                              {m.refRateLabel.split(' ')[0]}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-50 font-bold">
                          <td className="py-2.5 px-3 text-slate-900">4-Model Mean</td>
                          <td className="py-2.5 px-3 text-slate-600">All 4</td>
                          <td className="py-2.5 px-3 text-right">—</td>
                          <td className="py-2.5 px-3 text-right text-emerald-700">
                            {F5_BENCHMARK.meanEvasionLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-600">
                            {F5_BENCHMARK.researchMeanEvasionLabel}
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/50 font-bold">
                          <td className="py-2.5 px-3 text-slate-900">Held-Out Mean</td>
                          <td className="py-2.5 px-3 text-slate-600">Unseen</td>
                          <td className="py-2.5 px-3 text-right">—</td>
                          <td className="py-2.5 px-3 text-right text-emerald-700">
                            {F5_BENCHMARK.heldOutEvasionLabel}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-600">
                            {F5_BENCHMARK.researchHeldOutLabel}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Fast Mode · CPU Live Default
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                          Runtime Targets vs. Phase 2 Telemetry
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg text-amber-800">
                        Heuristic
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                            <th className="py-2.5 px-3">Preset</th>
                            <th className="py-2.5 px-3 text-right">Target SSIM</th>
                            <th className="py-2.5 px-3 text-right">Global SSIM</th>
                            <th className="py-2.5 px-3 text-right">Face SSIM</th>
                            <th className="py-2.5 px-3 text-right">PSNR</th>
                            <th className="py-2.5 px-3 text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {FAST_PRESET_LIST.map((p) => (
                            <tr key={p.name}>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{p.name}</td>
                              <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                                ≥ {p.targetSsim.toFixed(2)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                                {p.phase2GlobalSsim.toFixed(4)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">
                                {p.phase2FaceSsim.toFixed(4)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">
                                {p.phase2Psnr.toFixed(2)} dB
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                                {p.phase2LatencyLabel}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <p className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                    <strong>Disclaimer:</strong> Fast Mode is a lightweight visual heuristic and has not been benchmarked to the F5 LFW biometric evasion standard.
                  </p>
                </div>
              </div>

              {/* Published Limitations */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h3 className="text-lg font-extrabold text-slate-900">Published Limitations</h3>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
                  {PUBLISHED_LIMITATIONS.map((lim) => (
                    <li
                      key={lim}
                      className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* ── TAB 3: CONFIG MATRIX ──────────────────────────────────────── */}
          {activeTab === 'config' && (
            <section
              id="awcd-panel-config"
              role="tabpanel"
              aria-labelledby="awcd-tab-config"
              className="space-y-8"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {CONFIG_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setConfigFilter(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        configFilter === cat
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={configQuery}
                    onChange={(e) => setConfigQuery(e.target.value)}
                    placeholder="Filter keys, routes, env vars..."
                    aria-label="Filter configuration matrix"
                    className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white w-full sm:w-64"
                  />
                </div>
              </div>

              {(configFilter === 'All' || configFilter === 'Frontend') && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-4">
                    <Settings className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Frontend Configuration ({filteredFrontendConfig.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                          <th className="py-3 px-4">Item</th>
                          <th className="py-3 px-4">File / Key</th>
                          <th className="py-3 px-4">Default / Value</th>
                          <th className="py-3 px-4">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredFrontendConfig.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-500">
                              No frontend config rows match.
                            </td>
                          </tr>
                        ) : (
                          filteredFrontendConfig.map((row) => (
                            <tr key={row.item}>
                              <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                                {row.item}
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] text-emerald-800 whitespace-nowrap">
                                {row.key}
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] text-slate-800 whitespace-nowrap">
                                {row.value}
                              </td>
                              <td className="py-3 px-4 leading-relaxed">{row.notes}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(configFilter === 'All' || configFilter === 'Backend Env') && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-2">
                    <Lock className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Backend Env Contract ({filteredBackendEnv.length})
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Configured in backend <code className="font-mono">.env</code> or Hugging Face Space Secrets — never commit real credentials or personal emails.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                          <th className="py-3 px-4">Variable(s)</th>
                          <th className="py-3 px-4">Default</th>
                          <th className="py-3 px-4">Frontend / Runtime Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredBackendEnv.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-6 text-center text-slate-500">
                              No backend env variables match.
                            </td>
                          </tr>
                        ) : (
                          filteredBackendEnv.map((row) => (
                            <tr key={row.key}>
                              <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                                {row.key}
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                {row.defaultValue}
                              </td>
                              <td className="py-3 px-4 leading-relaxed">{row.impact}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(configFilter === 'All' || configFilter === 'API Contract') && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-4">
                    <Server className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-lg font-extrabold text-slate-900">
                      API Endpoint Contract ({filteredApiRoutes.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                          <th className="py-3 px-4">Method</th>
                          <th className="py-3 px-4">Path</th>
                          <th className="py-3 px-4">Caller</th>
                          <th className="py-3 px-4">Purpose</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredApiRoutes.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-500">
                              No API routes match.
                            </td>
                          </tr>
                        ) : (
                          filteredApiRoutes.map((row) => (
                            <tr key={`${row.method}-${row.path}`}>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border ${METHOD_BADGE[row.method] || 'bg-slate-100 text-slate-700 border-slate-200'}`}
                                >
                                  {row.method}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                                {row.path}
                              </td>
                              <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                {row.caller}
                              </td>
                              <td className="py-3 px-4 leading-relaxed">{row.purpose}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(configFilter === 'All' || configFilter === 'Deployments') && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {filteredDeployments.map((dep) => (
                    <div
                      key={dep.target}
                      className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col gap-2"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                        Deployment Target
                      </span>
                      <h4 className="text-sm font-extrabold text-slate-900">{dep.target}</h4>
                      <p className="text-[11px] font-mono text-slate-500">{dep.source}</p>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1">{dep.notes}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ── TAB 4: SIMULATOR CALIBRATION ──────────────────────────────── */}
          {activeTab === 'simulator' && (
            <section
              id="awcd-panel-simulator"
              role="tabpanel"
              aria-labelledby="awcd-tab-simulator"
              className="space-y-8"
            >
              {/* Interactive Slider Band Tester */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                      Backend Preset Mapping
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                      HeroDemoCard Slider &amp; Anchor Calibration
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                      Matches backend <code className="font-mono">strength_to_preset()</code> thresholds and linearly interpolates between verified Phase 2 CPU sample anchors in <code className="font-mono">src/data/varmanSpec.js</code>.
                    </p>
                  </div>

                  <div className="flex gap-1.5">
                    {FAST_PRESET_LIST.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setSimLevel(p.simLevel)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          simLevel === p.simLevel
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {p.name} ({p.simLevel}%)
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                    <span>Simulated Strength Slider</span>
                    <span className="font-mono text-emerald-700">
                      {simLevel}% → {presetName} Preset
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={simLevel}
                    onChange={(e) => setSimLevel(Number(e.target.value))}
                    aria-label="Simulated strength slider"
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <div className="grid grid-cols-3 text-[11px] font-mono text-slate-500 mt-2">
                    {SIMULATOR_CALIBRATION.sliderBands.map((band) => (
                      <div
                        key={band.preset}
                        className={`${
                          presetName === band.preset ? 'font-bold text-emerald-700' : ''
                        } ${
                          band.preset === 'Balanced'
                            ? 'text-center'
                            : band.preset === 'Aggressive'
                              ? 'text-right'
                              : ''
                        }`}
                      >
                        {band.range}: {band.preset}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Global SSIM', value: calibrated.globalSsim },
                    { label: 'Face SSIM (1.2×)', value: calibrated.faceSsim },
                    { label: 'PSNR', value: `${calibrated.psnr} dB` },
                    { label: 'Latency', value: `${calibrated.latencyMs} ms` },
                    { label: 'Warp Shift', value: `${calibrated.warpPct}%` },
                    { label: 'DCT Strength', value: calibrated.dctStrength },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="p-4 rounded-2xl border border-slate-200 bg-white text-center"
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {metric.label}
                      </div>
                      <div className="text-lg font-extrabold font-mono text-slate-900 mt-1">
                        {metric.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stage Timeline & SVG Geometry */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-emerald-600" />
                      <h3 className="text-base font-extrabold text-slate-900">
                        Simulate Run Stage Timings
                      </h3>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setStageMode('fast')}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          stageMode === 'fast'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Fast (CPU)
                      </button>
                      <button
                        type="button"
                        onClick={() => setStageMode('hard')}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          stageMode === 'hard'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        F5 (GPU)
                      </button>
                    </div>
                  </div>

                  <ol className="space-y-2.5">
                    {activeStageList.map((label, idx) => (
                      <li
                        key={label}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-bold text-slate-900">{label}</span>
                        <span className="font-mono text-[11px] text-emerald-700 font-semibold">
                          t = {SIMULATOR_CALIBRATION.scanStagesMs[idx]} ms
                        </span>
                      </li>
                    ))}
                  </ol>
                  <p className="text-[11px] text-slate-500 mt-4">
                    In <code className="font-mono">F5 · GPU</code> mode, the PGD step readout advances across ticks{' '}
                    <code className="font-mono text-slate-700">
                      {SIMULATOR_CALIBRATION.f5StepTicks.join(' → ')} / {F5_BENCHMARK.steps}
                    </code>
                    , while the Q{F5_BENCHMARK.jpegQuality} evasion bar panel remains pinned to measured {F5_BENCHMARK.meanEvasionLabel} (no extrapolated Q95 evasion rates).
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-base font-extrabold text-slate-900">
                      Geometry &amp; View Mode Contract
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">SVG viewBox</span>
                      <div className="font-mono font-bold text-slate-900 mt-1">{SIMULATOR_CALIBRATION.svgViewBox}</div>
                      <span className="text-[11px] text-slate-500">Aspect {SIMULATOR_CALIBRATION.viewportAspect}</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">DCT Overlay Grid</span>
                      <div className="font-mono font-bold text-slate-900 mt-1">{SIMULATOR_CALIBRATION.dctGridSize}</div>
                      <span className="text-[11px] text-slate-500">Zero Math.random() in render</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">YuNet Anchors</span>
                      <div className="font-mono font-bold text-slate-900 mt-1">
                        {SIMULATOR_CALIBRATION.keypointCount} keypoints
                      </div>
                      <span className="text-[11px] text-slate-500">
                        r={SIMULATOR_CALIBRATION.hitTargetRadiusPx}px transparent hit targets
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">F5 Grounding</span>
                      <div className="font-mono font-bold text-emerald-700 mt-1">
                        {F5_BENCHMARK.wholeSsim.toFixed(3)} / {F5_BENCHMARK.faceSsim.toFixed(3)}
                      </div>
                      <span className="text-[11px] text-slate-500">Whole / Face SSIM · {F5_BENCHMARK.diffJpegRange}</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {SIMULATOR_CALIBRATION.viewModes.map((vm) => (
                      <div key={vm.id} className="flex items-start gap-2.5 text-xs">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-bold text-slate-800 whitespace-nowrap">
                          {vm.label}
                        </span>
                        <span className="text-slate-600 leading-relaxed">{vm.behavior}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Cross-Links Banner */}
          <div className="mt-14 bg-slate-900 text-white rounded-3xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                Single Source of Truth
              </span>
              <h3 className="text-2xl font-extrabold text-white mt-1 mb-2">
                Want to test the live engine or inspect raw benchmarks?
              </h3>
              <p className="text-slate-300 text-xs leading-relaxed">
                Frontend URL: <code className="text-slate-200">{PROJECT_ENDPOINTS.frontendUrl}</code> · Backend Space: <code className="text-slate-200">{PROJECT_ENDPOINTS.hfSpaceId}</code> · Upload limit: {LIMITS.maxUploadMb} MB ({LIMITS.maxDimensionLabel}).
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/spec"
                className="bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold px-5 py-3 rounded-xl text-xs border border-slate-700 transition-colors"
              >
                Open Engine Spec
              </Link>
              <Link
                to="/upload"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl text-xs transition-colors shadow-md"
              >
                Protect an Image
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>VARMAN {VARMAN_VERSION} · AWCD Interactive Reference</span>
          <div className="flex flex-wrap items-center gap-5 font-semibold text-slate-600">
            <Link to="/" className="hover:text-emerald-700 transition-colors">Home</Link>
            <Link to="/spec" className="hover:text-emerald-700 transition-colors">Engine Spec</Link>
            <a
              href={PROJECT_ENDPOINTS.awcdMarkdownUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-700 transition-colors"
            >
              AWCD Markdown
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AwcdPage;
