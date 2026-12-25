import React, { useState, useRef, useEffect, useId } from 'react';
import { Link } from 'react-router-dom';
import {
  FAST_PRESET_LIST,
  F5_BENCHMARK,
  LIMITS,
  PRIVACY_LIFECYCLE_STEPS,
  SIMULATION_STAGES,
  VARMAN_VERSION,
} from '../data/varmanSpec';
import {
  Shield,
  Eye,
  Activity,
  CheckCircle,
  Sliders,
  Zap,
  Play,
  RotateCcw,
  Cpu,
  Scan,
  Sparkles,
  ArrowRight,
  Info,
  Upload,
  Lock,
  Image as ImageIcon,
  X,
} from 'lucide-react';

// Anchor measurements derived from the shared v4.0 spec (src/data/varmanSpec.js)
const FAST_ANCHORS = FAST_PRESET_LIST.map((p) => ({
  level: p.simLevel,
  preset: p.name,
  globalSsim: p.phase2GlobalSsim,
  faceSsim: p.phase2FaceSsim,
  psnr: p.phase2Psnr,
  latencyMs: p.phase2LatencyMs,
  warpPx: p.phase2WarpPx,
  warpPct: p.warpPct,
  dctStrength: p.dctStrength,
}));

const F5_PROFILE = {
  wholeSsim: F5_BENCHMARK.wholeSsim.toFixed(3),
  faceSsim: F5_BENCHMARK.faceSsim.toFixed(3),
  meanEvasion: F5_BENCHMARK.meanEvasionLabel,
  transferEvasion: F5_BENCHMARK.heldOutEvasionLabel,
  latency: F5_BENCHMARK.cudaLatencyLabel,
  models: [...F5_BENCHMARK.models]
    .sort((a, b) => b.flipRate - a.flipRate)
    .map((m) => ({ name: m.name, role: m.role, rate: m.flipRate, tau: m.tau })),
};

const FAST_PIPELINE_STAGES = SIMULATION_STAGES.fast;
const F5_PIPELINE_STAGES = SIMULATION_STAGES.hard;

// Canonical YuNet 5-point anchors mapped into SVG viewBox (0..280 x 0..210)
const KEYPOINTS = [
  { id: 're', label: 'Right Eye', x: 112, y: 88, dx: -1.0, dy: -0.55 },
  { id: 'le', label: 'Left Eye', x: 168, y: 88, dx: 1.0, dy: 0.55 },
  { id: 'nt', label: 'Nose Tip', x: 140, y: 114, dx: 0.15, dy: 1.05 },
  { id: 'rm', label: 'Right Mouth', x: 118, y: 146, dx: -0.8, dy: 0.65 },
  { id: 'lm', label: 'Left Mouth', x: 162, y: 146, dx: 0.85, dy: -0.5 },
];

// Deterministic DCT heatmap block pattern (no Math.random during render)
const DCT_CELLS = Array.from({ length: 36 }, (_, idx) => {
  const row = Math.floor(idx / 6);
  const col = idx % 6;
  const distCenter = Math.hypot(col - 2.5, row - 2.5);
  const insideMask = distCenter <= 2.9;
  const polarity = (row + col) % 2 === 0 ? 1 : -1;
  const weight = Math.max(0.2, 1 - distCenter / 3.4);
  return { idx, x: 92 + col * 16, y: 56 + row * 16, insideMask, polarity, weight };
});

function interpolateFastMetrics(level) {
  const clamped = Math.max(0, Math.min(100, level));

  if (clamped <= 30) {
    // Smooth ramp from subtle (0%) to Light (30%)
    const t0 = clamped / 30;
    return {
      globalSsim: (0.996 - t0 * (0.996 - 0.978)).toFixed(3),
      faceSsim: (0.994 - t0 * (0.994 - 0.967)).toFixed(3),
      psnr: (45.0 - t0 * (45.0 - 41.28)).toFixed(2),
      latencyMs: Math.round(520 + t0 * (700 - 520)),
      warpPx: (t0 * 1.04).toFixed(2),
      warpPct: (t0 * 0.5).toFixed(1),
      dctStrength: (t0 * 3.0).toFixed(1),
    };
  }

  let a;
  let b;
  let t;
  if (clamped <= 65) {
    a = FAST_ANCHORS[0];
    b = FAST_ANCHORS[1];
    t = (clamped - 30) / (65 - 30);
  } else {
    a = FAST_ANCHORS[1];
    b = FAST_ANCHORS[2];
    t = (clamped - 65) / (95 - 65);
  }

  return {
    globalSsim: Math.max(0.9, a.globalSsim + t * (b.globalSsim - a.globalSsim)).toFixed(3),
    faceSsim: Math.max(0.9, a.faceSsim + t * (b.faceSsim - a.faceSsim)).toFixed(3),
    psnr: (a.psnr + t * (b.psnr - a.psnr)).toFixed(2),
    latencyMs: Math.round(a.latencyMs + t * (b.latencyMs - a.latencyMs)),
    warpPx: (a.warpPx + t * (b.warpPx - a.warpPx)).toFixed(2),
    warpPct: Math.min(2.7, a.warpPct + t * (b.warpPct - a.warpPct)).toFixed(1),
    dctStrength: (a.dctStrength + t * (b.dctStrength - a.dctStrength)).toFixed(1),
  };
}

function mapLevelToPreset(level) {
  if (level < 34) return 'Light';
  if (level > 67) return 'Aggressive';
  return 'Balanced';
}

const ALLOWED_SANDBOX_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SHORT_LIFECYCLE_LABELS = ['Upload', 'Protect', 'os.remove', 'AES Seal', 'Del PNG'];

const HeroDemoCard = () => {
  const uid = useId().replace(/:/g, '');
  const xrayClipId = `varman-xray-lens-${uid}`;
  const maskGradId = `f5-feather-mask-${uid}`;
  const [cardMode, setCardMode] = useState('topology'); // 'topology' | 'sandbox'
  const [preset, setPreset] = useState('Balanced'); // 'Light' | 'Balanced' | 'Aggressive' | 'F5'
  const [viewMode, setViewMode] = useState('protected'); // 'original' | 'protected' | 'ai_view'
  const [disruptionLevel, setDisruptionLevel] = useState(65); // 0..100 for Fast Mode
  const [jpegQuality, setJpegQuality] = useState(50); // Q50..Q95 stress preview for F5
  const [hoveredKeypoint, setHoveredKeypoint] = useState(null);
  const [xrayEnabled, setXrayEnabled] = useState(true);
  const [scanActive, setScanActive] = useState(false);
  const [scanStageIdx, setScanStageIdx] = useState(0);
  const [pgdStep, setPgdStep] = useState(25);
  const [pointer, setPointer] = useState({
    x: 0,
    y: 0,
    svgX: 140,
    svgY: 105,
    pctX: 50,
    pctY: 50,
    inside: false,
  });

  // Zero-upload local photo sandbox state
  const [sandboxSourceUrl, setSandboxSourceUrl] = useState(null);
  const [sandboxSourceLabel, setSandboxSourceLabel] = useState('');
  const [sandboxResult, setSandboxResult] = useState(null);
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxError, setSandboxError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Interactive Privacy Lifecycle Stepper state
  const [lifecycleIdx, setLifecycleIdx] = useState(0);
  const [lifecyclePlaying, setLifecyclePlaying] = useState(false);

  const viewportRef = useRef(null);
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);
  const timersRef = useRef([]);
  const lifecycleTimerRef = useRef(null);

  const isHardMode = preset === 'F5';
  const isSandboxMode = cardMode === 'sandbox';
  const fastMetrics = interpolateFastMetrics(disruptionLevel);
  const presetLevels = {
    Light: 30,
    Balanced: 65,
    Aggressive: 95,
  };

  const clearRunTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  const clearLifecycleTimer = () => {
    if (lifecycleTimerRef.current) {
      clearInterval(lifecycleTimerRef.current);
      lifecycleTimerRef.current = null;
    }
  };

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearRunTimers();
      clearLifecycleTimer();
      revokeObjectUrl();
    };
  }, []);

  // Process local sandbox image inside browser memory whenever inputs change
  useEffect(() => {
    if (!sandboxSourceUrl) return undefined;
    let cancelled = false;
    setSandboxBusy(true);
    setSandboxError('');

    import('../utils/localSandbox')
      .then(({ processLocalSandboxImage }) =>
        processLocalSandboxImage(sandboxSourceUrl, {
          mode: isHardMode ? 'hard' : 'fast',
          dctStrength: Number(fastMetrics.dctStrength),
          jpegQuality,
        })
      )
      .then((res) => {
        if (!cancelled) {
          setSandboxResult(res);
          setSandboxBusy(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSandboxError('Could not process this image locally in the browser.');
          setSandboxBusy(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sandboxSourceUrl, isHardMode, fastMetrics.dctStrength, jpegQuality]);

  const handleLoadSamplePortrait = async () => {
    setSandboxError('');
    setSandboxBusy(true);
    try {
      const { generateSamplePortraitDataUrl } = await import('../utils/localSandbox');
      revokeObjectUrl();
      setCardMode('sandbox');
      setSandboxSourceUrl(generateSamplePortraitDataUrl());
      setSandboxSourceLabel('Sample Portrait');
      if (viewMode === 'original') setViewMode('protected');
    } catch {
      setSandboxError('Failed to initialize the local sample portrait.');
      setSandboxBusy(false);
    }
  };

  const handleLocalFile = (file) => {
    if (!file) return;
    if (!ALLOWED_SANDBOX_TYPES.has(file.type)) {
      setSandboxError(`Unsupported file type. Use ${LIMITS.allowedFormatsLabel}.`);
      return;
    }
    if (file.size > LIMITS.maxUploadMb * 1024 * 1024) {
      setSandboxError(`File exceeds ${LIMITS.maxUploadMb} MB preview limit.`);
      return;
    }
    setSandboxError('');
    revokeObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setCardMode('sandbox');
    setSandboxSourceUrl(url);
    setSandboxSourceLabel(file.name.slice(0, 28));
    if (viewMode === 'original') setViewMode('protected');
  };

  const handleResetSandbox = () => {
    revokeObjectUrl();
    setSandboxSourceUrl(null);
    setSandboxSourceLabel('');
    setSandboxResult(null);
    setSandboxError('');
    setSandboxBusy(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleToggleLifecyclePlay = () => {
    if (lifecyclePlaying) {
      clearLifecycleTimer();
      setLifecyclePlaying(false);
      return;
    }
    clearLifecycleTimer();
    setLifecycleIdx(0);
    setLifecyclePlaying(true);
    let step = 0;
    lifecycleTimerRef.current = setInterval(() => {
      step += 1;
      if (step >= PRIVACY_LIFECYCLE_STEPS.length) {
        clearLifecycleTimer();
        setLifecyclePlaying(false);
      } else {
        setLifecycleIdx(step);
      }
    }, 1150);
  };

  const triggerPipelineRun = (targetHard = isHardMode) => {
    clearRunTimers();
    setScanActive(true);
    setScanStageIdx(0);
    setPgdStep(targetHard ? 1 : 0);

    if (viewMode === 'original') {
      setViewMode('protected');
    }

    const stageTimers = [320, 680, 1080, 1460];
    stageTimers.forEach((delay, idx) => {
      const tid = setTimeout(() => {
        if (idx < 3) {
          setScanStageIdx(idx + 1);
          if (targetHard && idx === 1) setPgdStep(13);
          if (targetHard && idx === 2) setPgdStep(25);
        } else {
          setScanActive(false);
          setPgdStep(25);
        }
      }, delay);
      timersRef.current.push(tid);
    });
  };

  const handlePresetSelect = (selected) => {
    setPreset(selected);
    if (selected === 'F5') {
      setPgdStep(25);
      if (!isSandboxMode) triggerPipelineRun(true);
    } else {
      setDisruptionLevel(presetLevels[selected]);
      if (!isSandboxMode) triggerPipelineRun(false);
    }
  };

  const handleSliderChange = (nextVal) => {
    setDisruptionLevel(nextVal);
    setPreset(mapLevelToPreset(nextVal));
  };

  const handleMouseMove = (e) => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setPointer({
      x: (normX - 0.5) * 18,
      y: (normY - 0.5) * 18,
      svgX: normX * 280,
      svgY: 12 + normY * 186,
      pctX: normX * 100,
      pctY: normY * 100,
      inside: true,
    });
  };

  const handleMouseLeave = () => {
    setPointer((prev) => ({ ...prev, x: 0, y: 0, inside: false }));
    setHoveredKeypoint(null);
  };

  const handleViewportDragOver = (e) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleViewportDragLeave = () => {
    setIsDragging(false);
  };

  const handleViewportDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleLocalFile(file);
  };

  const stages = isHardMode ? F5_PIPELINE_STAGES : FAST_PIPELINE_STAGES;
  const activeStageLabel = stages[scanStageIdx] || stages[0];
  const activeLifecycleStep = PRIVACY_LIFECYCLE_STEPS[lifecycleIdx] || PRIVACY_LIFECYCLE_STEPS[0];

  // Visual geometric shift inside SVG: subtle micro-warp in Fast Mode, minimal spatial distortion + strong PGD field in F5
  const effectiveIntensity = isHardMode ? 0.85 : disruptionLevel / 100;
  const svgShiftAmp = viewMode === 'original' ? 0 : isHardMode ? 2.4 : effectiveIntensity * 6.5;

  // F5 visual compression stress factor along DiffJPEG Q50..Q95 training band
  const jpegDelta = (jpegQuality - 50) / 45; // 0 at Q50, 1 at Q95

  // Subtle JPEG macroblock intensity in AI View
  const dctGridOpacity =
    viewMode === 'original'
      ? 0
      : isHardMode
        ? 0.24 + (1 - jpegDelta) * 0.2
        : 0.08 + effectiveIntensity * 0.26;

  return (
    <div className="w-full bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xl shadow-slate-900/5 flex flex-col gap-2.5 relative overflow-hidden selection:bg-emerald-100 font-sans">
      {/* Header & Mode Selector */}
      <div className="flex flex-col gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                scanActive ? 'bg-amber-500 animate-ping' : 'bg-emerald-500 animate-pulse'
              }`}
            ></span>
            <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wider truncate">
              Interactive Engine Simulator
            </span>
          </div>

          {isSandboxMode && sandboxSourceUrl ? (
            <button
              type="button"
              onClick={handleResetSandbox}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0"
              title="Clear local photo from browser memory"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => triggerPipelineRun(isHardMode)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm active:scale-95"
              title="Animate Varman protection pipeline"
            >
              {scanActive ? (
                <>
                  <RotateCcw className="w-3 h-3 text-emerald-400 animate-spin" />
                  <span>Running</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                  <span>Simulate Run</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Mode Switch: Topology Simulator vs Zero-Upload Local Photo Sandbox */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold gap-1">
          <button
            type="button"
            onClick={() => setCardMode('topology')}
            className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              !isSandboxMode
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>Topology Sim</span>
          </button>
          <button
            type="button"
            onClick={() => setCardMode('sandbox')}
            className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              isSandboxMode
                ? 'bg-white text-emerald-800 shadow-sm border border-emerald-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
            <span>Local Photo Sandbox</span>
            <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 text-[9px] font-mono border border-emerald-200">
              0 Upload
            </span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-label="Choose a local portrait image for browser-only DCT preview"
          onChange={(e) => handleLocalFile(e.target.files?.[0])}
        />

        {/* Preset Pills: 3 CPU Fast Mode presets + Hard Mode F5 */}
        <div className="grid grid-cols-4 bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] sm:text-xs font-semibold gap-1">
          {['Light', 'Balanced', 'Aggressive'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handlePresetSelect(p)}
              className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer truncate ${
                preset === p
                  ? 'bg-slate-900 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handlePresetSelect('F5')}
            className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 truncate ${
              isHardMode
                ? 'bg-emerald-600 text-white shadow-sm font-bold'
                : 'text-emerald-700 hover:bg-emerald-50 font-bold'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>F5 · GPU</span>
          </button>
        </div>

        {/* Engine Architecture Tag */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium px-0.5">
          <span className="flex items-center gap-1.5 truncate">
            <Cpu className={`w-3.5 h-3.5 shrink-0 ${isHardMode ? 'text-emerald-600' : 'text-slate-500'}`} />
            {isHardMode
              ? 'Hard Mode (F5): 25-Step Paste-Aware EOT-PGD + DiffJPEG'
              : `Fast Mode (${preset}): YuNet + ${fastMetrics.warpPct}% Warp + Y-DCT`}
          </span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
            {VARMAN_VERSION}
          </span>
        </div>
      </div>

      {/* Interactive Face Canvas Viewport / Zero-Upload Local Photo Sandbox */}
      <div
        ref={viewportRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onDragOver={handleViewportDragOver}
        onDragLeave={handleViewportDragLeave}
        onDrop={handleViewportDrop}
        onClick={() => {
          if (!isSandboxMode) triggerPipelineRun(isHardMode);
        }}
        className={`relative w-full aspect-[3/2] bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border shadow-inner select-none transition-colors cursor-crosshair ${
          isDragging
            ? 'border-emerald-400 ring-2 ring-emerald-400/60'
            : 'border-slate-800'
        }`}
      >
        {isSandboxMode ? (
          sandboxResult ? (
            <>
              <img
                src={
                  viewMode === 'original'
                    ? sandboxResult.originalUrl
                    : viewMode === 'ai_view'
                      ? sandboxResult.heatmapUrl
                      : sandboxResult.protectedUrl
                }
                alt={`Local browser sandbox ${viewMode} preview`}
                className="w-full h-full object-contain pointer-events-none"
                draggable={false}
              />

              {/* Real amplified |ΔY| X-Ray Lens under cursor */}
              {xrayEnabled && pointer.inside && viewMode === 'protected' && (
                <>
                  <img
                    src={sandboxResult.heatmapUrl}
                    alt="Amplified luminance delta lens"
                    className="w-full h-full object-contain absolute inset-0 pointer-events-none"
                    style={{
                      clipPath: `circle(36px at ${pointer.pctX}% ${pointer.pctY}%)`,
                    }}
                    draggable={false}
                  />
                  <div
                    className="absolute w-[72px] h-[72px] rounded-full border border-emerald-300 border-dashed pointer-events-none -translate-x-1/2 -translate-y-1/2 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                    style={{ left: `${pointer.pctX}%`, top: `${pointer.pctY}%` }}
                  />
                </>
              )}

              {/* HUD Top Left */}
              <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/70 flex items-center gap-2 text-[10px] font-mono text-white shadow-sm z-20">
                <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate max-w-[165px]">
                  {sandboxBusy
                    ? 'Computing local 8×8 DCT...'
                    : `${sandboxSourceLabel || 'Local'} · ${sandboxResult.width}×${sandboxResult.height}`}
                </span>
              </div>

              {/* HUD Top Right: X-Ray Toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setXrayEnabled((prev) => !prev);
                }}
                className={`absolute top-3 right-3 backdrop-blur-md px-2.5 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors z-20 ${
                  xrayEnabled && viewMode === 'protected'
                    ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Scan className="w-3 h-3" />
                <span>{xrayEnabled ? 'X-Ray: ON' : 'X-Ray: OFF'}</span>
              </button>

              {/* HUD Bottom Left */}
              <div className="hidden sm:flex absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] font-mono text-emerald-300 items-center gap-1.5 z-20 pointer-events-none">
                <span>Processed locally · 0 bytes uploaded</span>
              </div>

              {/* HUD Bottom Right */}
              <div className="absolute bottom-3 right-3 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/70 flex items-center gap-1.5 text-[10px] font-mono z-20">
                {viewMode === 'original' ? (
                  <span className="text-slate-300">Original (SSIM 1.000)</span>
                ) : viewMode === 'ai_view' ? (
                  <span className="text-emerald-300 font-bold">14× Signed |ΔY| Map</span>
                ) : (
                  <span className="text-emerald-400 font-bold">SSIM {sandboxResult.ssim}</span>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-6 py-4 gap-3 z-10">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
                <Upload className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-white">
                  {sandboxBusy
                    ? 'Processing image locally...'
                    : 'Drop a photo here or load the built-in sample'}
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                  Runs HTML5 <code className="font-mono text-slate-300">&lt;canvas&gt;</code> 8×8 Y-DCT &amp; JPEG re-encoding strictly in your browser — zero network upload.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSamplePortrait}
                  disabled={sandboxBusy}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
                >
                  Load Sample Portrait
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sandboxBusy}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60"
                >
                  Choose Local Photo
                </button>
              </div>
              {sandboxError && (
                <p className="text-[11px] text-rose-300 font-medium">{sandboxError}</p>
              )}
            </div>
          )
        ) : (
        <>
        {/* Background Technical Grid */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none transition-transform duration-150 ease-out"
          style={{
            backgroundImage:
              'linear-gradient(to right, #059669 1px, transparent 1px), linear-gradient(to bottom, #059669 1px, transparent 1px)',
            backgroundSize: '22px 22px',
            transform: `translate(${pointer.x * 0.4}px, ${pointer.y * 0.4}px)`,
          }}
        ></div>

        {/* AI View Adversarial / JPEG Stress Field */}
        {viewMode === 'ai_view' && (
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              backgroundImage: isHardMode
                ? 'radial-gradient(circle at center, rgba(16, 185, 129, 0.25) 0%, rgba(239, 68, 68, 0.22) 55%, transparent 80%)'
                : 'radial-gradient(circle at center, rgba(245, 158, 11, 0.22) 0%, transparent 72%)',
            }}
          ></div>
        )}

        {/* Animated Laser Scan Sweep during Simulate Run */}
        {scanActive && (
          <div
            className="absolute inset-x-0 h-0.5 bg-emerald-400 shadow-[0_0_14px_3px_rgba(52,211,153,0.7)] pointer-events-none z-20 transition-all duration-300"
            style={{
              top: `${18 + scanStageIdx * 24}%`,
            }}
          ></div>
        )}

        {/* Interactive SVG Face Topology & Perturbation Visualization */}
        <svg
          className="w-full h-full relative z-10 transition-transform duration-150 ease-out"
          viewBox="0 12 280 186"
          fill="none"
          style={{
            transform: `translate(${pointer.x * 0.55}px, ${pointer.y * 0.55}px)`,
          }}
        >
          <defs>
            <clipPath id={xrayClipId}>
              <circle cx={pointer.svgX} cy={pointer.svgY} r="36" />
            </clipPath>
            <radialGradient id={maskGradId} cx="50%" cy="50%" r="50%">
              <stop offset="62%" stopColor="#10b981" stopOpacity="0.18" />
              <stop offset="86%" stopColor="#10b981" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 1.2x Face Crop Bounding Brackets */}
          <g stroke={viewMode === 'ai_view' ? '#f59e0b' : '#334155'} strokeWidth="1.25">
            <path d="M80 42 H94 M80 42 V56" />
            <path d="M200 42 H186 M200 42 V56" />
            <path d="M80 172 H94 M80 172 V158" />
            <path d="M200 172 H186 M200 172 V158" />
          </g>

          {/* Hard Mode F5: 1.15x Feathered Elliptical Paste Mask */}
          {isHardMode && viewMode !== 'original' && (
            <g>
              <ellipse cx="140" cy="108" rx="54" ry="65" fill={`url(#${maskGradId})`} />
              <ellipse
                cx="140"
                cy="108"
                rx="54"
                ry="65"
                stroke="#34d399"
                strokeWidth="1.25"
                strokeDasharray="5 4"
                className="animate-pulse"
              />
            </g>
          )}

          {/* 8x8 Y-Channel DCT Spatial Blocks (Base faint layer inside face mask) */}
          {viewMode !== 'original' && (
            <g opacity={dctGridOpacity}>
              {DCT_CELLS.filter((c) => c.insideMask).map((c) => (
                <rect
                  key={c.idx}
                  x={c.x}
                  y={c.y}
                  width="14"
                  height="14"
                  rx="2"
                  fill={c.polarity > 0 ? '#10b981' : '#38bdf8'}
                  fillOpacity={c.weight * (isHardMode ? 0.35 : 0.25)}
                  stroke={viewMode === 'ai_view' ? '#f87171' : '#10b981'}
                  strokeOpacity="0.35"
                  strokeWidth="0.6"
                />
              ))}
            </g>
          )}

          {/* Stylized Biometric Face Silhouette & Contours */}
          <g
            stroke={
              viewMode === 'ai_view'
                ? isHardMode
                  ? '#ef4444'
                  : '#f59e0b'
                : viewMode === 'original'
                  ? '#64748b'
                  : '#059669'
            }
            strokeWidth="1.6"
            strokeDasharray={viewMode === 'ai_view' ? '4 3' : 'none'}
            className="transition-colors duration-300"
          >
            {/* Outer Head & Jawline */}
            <path d="M90 88 C90 50, 190 50, 190 88 C192 122, 174 164, 140 172 C106 164, 88 122, 90 88 Z" />
            {/* Brow Arches */}
            <path d="M98 78 Q112 71 126 76" strokeOpacity="0.65" strokeWidth="1.2" />
            <path d="M154 76 Q168 71 182 78" strokeOpacity="0.65" strokeWidth="1.2" />
            {/* Eye Contours */}
            <ellipse cx="112" cy="88" rx="11" ry="5.5" strokeOpacity="0.7" strokeWidth="1.1" />
            <ellipse cx="168" cy="88" rx="11" ry="5.5" strokeOpacity="0.7" strokeWidth="1.1" />
            {/* Nose Bridge */}
            <path d="M140 86 L136 112 Q140 118 144 112 L140 86" strokeOpacity="0.55" strokeWidth="1.1" />
            {/* Mouth Contour */}
            <path d="M118 146 Q140 154 162 146" strokeOpacity="0.65" strokeWidth="1.2" />
          </g>

          {/* Landmark Anchor Mesh & Displacement Vectors */}
          {(() => {
            const shifted = KEYPOINTS.map((kp) => ({
              ...kp,
              sx: kp.x + kp.dx * svgShiftAmp,
              sy: kp.y + kp.dy * svgShiftAmp,
            }));

            const accentStroke =
              viewMode === 'ai_view' ? '#ef4444' : viewMode === 'original' ? '#94a3b8' : '#10b981';
            const fillTint =
              viewMode === 'ai_view'
                ? 'rgba(239,68,68,0.10)'
                : viewMode === 'original'
                  ? 'rgba(148,163,184,0.08)'
                  : 'rgba(16,185,129,0.10)';

            return (
              <>
                <polygon
                  points={`${shifted[0].sx},${shifted[0].sy} ${shifted[1].sx},${shifted[1].sy} ${shifted[2].sx},${shifted[2].sy}`}
                  stroke={accentStroke}
                  strokeWidth="1.25"
                  strokeOpacity="0.55"
                  fill={fillTint}
                />
                <polygon
                  points={`${shifted[3].sx},${shifted[3].sy} ${shifted[4].sx},${shifted[4].sy} ${shifted[2].sx},${shifted[2].sy}`}
                  stroke={accentStroke}
                  strokeWidth="1.25"
                  strokeOpacity="0.55"
                  fill={fillTint}
                />

                {/* Original -> Shifted Micro-Warp Vectors & Interactive Keypoints */}
                {shifted.map((kp) => {
                  const isHovered = hoveredKeypoint === kp.id;
                  return (
                    <g
                      key={kp.id}
                      onMouseEnter={() => setHoveredKeypoint(kp.id)}
                      onMouseLeave={() => setHoveredKeypoint(null)}
                      className="cursor-pointer"
                    >
                      {viewMode !== 'original' && (
                        <>
                          <circle cx={kp.x} cy={kp.y} r="2" fill="#475569" />
                          <line
                            x1={kp.x}
                            y1={kp.y}
                            x2={kp.sx}
                            y2={kp.sy}
                            stroke="#f43f5e"
                            strokeWidth="1.8"
                          />
                        </>
                      )}
                      {/* Hover Target Ring */}
                      {isHovered && (
                        <circle
                          cx={kp.sx}
                          cy={kp.sy}
                          r="9"
                          stroke="#34d399"
                          strokeWidth="1.2"
                          strokeDasharray="2 2"
                        />
                      )}
                      <circle
                        cx={kp.sx}
                        cy={kp.sy}
                        r="11"
                        fill="transparent"
                      />
                      <circle
                        cx={kp.sx}
                        cy={kp.sy}
                        r={isHovered ? 5.2 : 4}
                        fill={viewMode === 'ai_view' ? '#ef4444' : viewMode === 'original' ? '#cbd5e1' : '#10b981'}
                        stroke="#020617"
                        strokeWidth="1.2"
                      />
                    </g>
                  );
                })}
              </>
            );
          })()}

          {/* Interactive Cursor Perturbation X-Ray Lens (magnifies hidden Y-DCT / PGD field under cursor) */}
          {xrayEnabled && pointer.inside && viewMode !== 'original' && (
            <g clipPath={`url(#${xrayClipId})`} className="pointer-events-none">
              <rect x="0" y="0" width="280" height="210" fill="rgba(2, 6, 23, 0.78)" />
              {DCT_CELLS.map((c) => (
                <g key={`xray-${c.idx}`}>
                  <rect
                    x={c.x}
                    y={c.y}
                    width="14"
                    height="14"
                    rx="1.5"
                    fill={
                      isHardMode
                        ? c.polarity > 0
                          ? '#10b981'
                          : '#f43f5e'
                        : c.polarity > 0
                          ? '#34d399'
                          : '#38bdf8'
                    }
                    fillOpacity={c.insideMask ? 0.55 : 0.14}
                    stroke="#a7f3d0"
                    strokeWidth="0.6"
                    strokeOpacity="0.6"
                  />
                  {c.insideMask && (
                    <text
                      x={c.x + 7}
                      y={c.y + 9.5}
                      textAnchor="middle"
                      fill="#ecfdf5"
                      fontSize="6"
                      fontFamily="monospace"
                    >
                      {c.polarity > 0 ? '+Δ' : '-Δ'}
                    </text>
                  )}
                </g>
              ))}
            </g>
          )}

          {/* X-Ray Lens Border Ring */}
          {xrayEnabled && pointer.inside && viewMode !== 'original' && (
            <circle
              cx={pointer.svgX}
              cy={pointer.svgY}
              r="36"
              stroke="#34d399"
              strokeWidth="1.5"
              strokeDasharray="4 2"
              className="pointer-events-none"
            />
          )}
        </svg>

        {/* HUD Top Left: Pipeline Stage or Hovered Landmark */}
        <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/70 flex items-center gap-2 text-[11px] font-mono text-white shadow-sm z-20">
          <Activity className={`w-3.5 h-3.5 ${scanActive ? 'text-amber-400' : 'text-emerald-400'}`} />
          <span>
            {hoveredKeypoint
              ? (() => {
                  const kp = KEYPOINTS.find((k) => k.id === hoveredKeypoint);
                  return kp
                    ? `${kp.label} (${isHardMode ? 'EOT ±2px' : `Δ${fastMetrics.warpPx}px`})`
                    : 'YuNet 5 Keypoints';
                })()
              : scanActive
                ? activeStageLabel
                : isHardMode
                  ? `F5 Mask 1.15x · Step ${pgdStep}/25`
                  : 'YuNet: 5 Keypoints Anchored'}
          </span>
        </div>

        {/* HUD Top Right: X-Ray Lens Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setXrayEnabled((prev) => !prev);
          }}
          className={`absolute top-3 right-3 backdrop-blur-md px-2.5 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors z-20 ${
            xrayEnabled && viewMode !== 'original'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
          title="Toggle cursor Y-delta X-Ray inspection lens"
        >
          <Scan className="w-3 h-3" />
          <span>{xrayEnabled ? 'X-Ray Lens: ON' : 'X-Ray Lens: OFF'}</span>
        </button>

        {/* HUD Bottom Left Hint */}
        <div className="hidden sm:flex absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] font-mono text-slate-400 items-center gap-1.5 z-20 pointer-events-none">
          <span>{viewMode === 'original' ? 'Baseline Input' : 'Hover: X-Ray · Click: Scan'}</span>
        </div>

        {/* HUD Bottom Right Status */}
        <div className="absolute bottom-3 right-3 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/70 flex items-center gap-1.5 text-[11px] font-mono z-20">
          {viewMode === 'original' ? (
            <span className="text-slate-300 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-400" /> Unprotected (SSIM 1.000)
            </span>
          ) : viewMode === 'ai_view' ? (
            isHardMode ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> LFW Q50 Evasion: {F5_PROFILE.meanEvasion}
              </span>
            ) : (
              <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> CPU Heuristic (Not F5 LFW)
              </span>
            )
          ) : (
            <span className="text-emerald-400 flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5" />
              SSIM {isHardMode ? F5_PROFILE.wholeSsim : fastMetrics.globalSsim} (Passed)
            </span>
          )}
        </div>
        </>
        )}
      </div>

      {/* Mode-Specific Interactive Slider */}
      {isHardMode ? (
        <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-950">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-emerald-600" /> DiffJPEG Compression Preview
            </span>
            <span className="font-mono text-emerald-700 font-bold">Q{jpegQuality} · Training Band</span>
          </div>
          <input
            type="range"
            min="50"
            max="95"
            step="5"
            aria-label="JPEG quality stress level"
            value={jpegQuality}
            onChange={(e) => setJpegQuality(Number(e.target.value))}
            className="w-full accent-emerald-600 cursor-pointer h-2 bg-emerald-200/70 rounded-lg"
          />
          <div className="flex justify-between text-[10px] font-mono text-emerald-800/80">
            <span>Q50 (LFW Benchmark)</span>
            <span>Q75</span>
            <span>Q95 (DiffJPEG Max)</span>
          </div>
        </div>
      ) : (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-emerald-600" /> Fast Mode Strength (Maps to Preset)
            </span>
            <span className="font-mono text-emerald-600 font-bold">
              {disruptionLevel}% · {preset}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Fast mode disruption strength"
            value={disruptionLevel}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="w-full accent-slate-900 cursor-pointer h-2 bg-slate-200 rounded-lg"
          />
        </div>
      )}

      {/* View Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setViewMode('original')}
          className={`py-1.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            viewMode === 'original'
              ? 'bg-white text-slate-900 shadow-sm font-bold border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-slate-500" />
          Original
        </button>

        <button
          type="button"
          onClick={() => setViewMode('protected')}
          className={`py-1.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            viewMode === 'protected'
              ? 'bg-white text-emerald-700 shadow-sm font-bold border border-emerald-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-emerald-600" />
          Protected
        </button>

        <button
          type="button"
          onClick={() => setViewMode('ai_view')}
          className={`py-1.5 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            viewMode === 'ai_view'
              ? 'bg-white text-red-700 shadow-sm font-bold border border-red-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-red-600" />
          {isSandboxMode ? 'Delta Map' : 'AI / Q50 View'}
        </button>
      </div>

      {/* Calibrated 4-Model Evasion / Honest Heuristic Drawer in AI View */}
      {viewMode === 'ai_view' && (
        isSandboxMode ? (
          <div className="p-2.5 rounded-2xl bg-slate-900 text-slate-200 border border-slate-800 text-[11px] flex items-center justify-between gap-2">
            <span>
              <strong className="text-emerald-400">Signed |ΔY| Heatmap (14×):</strong> Emerald = +ΔY, rose = −ΔY. Local browser preview only — does not run backend YuNet or CUDA F5.
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 font-bold text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
            >
              Swap Photo
            </button>
          </div>
        ) : isHardMode ? (
          <div className="p-2.5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-emerald-400">150-LFW Q50 Model Flip Rates (1% FAR)</span>
              <span className="font-mono text-slate-300">Held-Out Mean: {F5_PROFILE.transferEvasion}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
              {F5_PROFILE.models.map((m) => (
                <div key={m.name} className="space-y-0.5">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-200">{m.name}</span>
                    <span className="text-emerald-400 font-bold">{m.rate.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.role === 'Held-Out' ? 'bg-emerald-400' : 'bg-sky-400'}`}
                      style={{ width: `${m.rate}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-start justify-between gap-3">
            <span>
              <strong>CPU Fast Mode ({preset}):</strong> Sub-second visual heuristic (DCT strength{' '}
              <code>{fastMetrics.dctStrength}</code>). Switch to <strong>F5 · GPU</strong> to inspect measured LFW Q50 evasion.
            </span>
            <button
              type="button"
              onClick={() => handlePresetSelect('F5')}
              className="shrink-0 font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
            >
              Try F5
            </button>
          </div>
        )
      )}

      {/* Calibrated / Live Local Bottom 4 Metric Gauges */}
      {isSandboxMode && sandboxResult ? (
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Local SSIM</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{sandboxResult.ssim}</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Local PSNR</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{sandboxResult.psnr} dB</div>
          </div>
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-mono text-emerald-700 uppercase font-semibold">Max |ΔY|</div>
            <div className="text-[13px] font-extrabold font-mono text-emerald-700">{sandboxResult.maxDeltaY} / 255</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Preview</div>
            <div className="text-[11px] font-extrabold font-mono text-slate-900 mt-0.5 truncate">{isHardMode ? `JPEG Q${jpegQuality}` : 'PNG DCT'}</div>
          </div>
        </div>
      ) : isHardMode ? (
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Whole SSIM</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{F5_PROFILE.wholeSsim}</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Face SSIM</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{F5_PROFILE.faceSsim}</div>
          </div>
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-mono text-emerald-700 uppercase font-semibold">LFW Flip</div>
            <div className="text-[13px] font-extrabold font-mono text-emerald-700">{F5_PROFILE.meanEvasion}</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">CUDA Time</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{F5_PROFILE.latency}</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Global SSIM</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{fastMetrics.globalSsim}</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Face SSIM</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{fastMetrics.faceSsim}</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">PSNR</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{fastMetrics.psnr} dB</div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">CPU Time</div>
            <div className="text-[13px] font-extrabold font-mono text-slate-900">{fastMetrics.latencyMs} ms</div>
          </div>
        </div>
      )}

      {/* Interactive Privacy Lifecycle Stepper */}
      <div className="pt-2.5 border-t border-slate-100 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-emerald-600" />
            Privacy Lifecycle (Zero Raw Retention)
          </span>
          <button
            type="button"
            onClick={handleToggleLifecyclePlay}
            className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <Play className="w-2.5 h-2.5 fill-emerald-700" />
            <span>{lifecyclePlaying ? 'Stop' : 'Trace Steps'}</span>
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {PRIVACY_LIFECYCLE_STEPS.map((st, idx) => {
            const active = idx === lifecycleIdx;
            const completed = idx < lifecycleIdx;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  clearLifecycleTimer();
                  setLifecyclePlaying(false);
                  setLifecycleIdx(idx);
                }}
                className={`px-1 py-1.5 rounded-lg border text-[9px] sm:text-[10px] font-bold transition-all cursor-pointer truncate ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : completed
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
                title={`${st.step}. ${st.label}`}
              >
                <span className="font-mono mr-0.5">{st.step}</span>
                <span className="hidden sm:inline">{SHORT_LIFECYCLE_LABELS[idx]}</span>
              </button>
            );
          })}
        </div>

        <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-snug">
          <span className="font-extrabold text-slate-900 mr-1.5">
            {activeLifecycleStep.step}. {activeLifecycleStep.label}:
          </span>
          {activeLifecycleStep.detail}
        </div>
      </div>

      {/* Footer Link to Full Benchmarks */}
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>
          {isSandboxMode
            ? 'Local canvas preview — zero bytes leave your browser'
            : `Illustrative simulator calibrated to ${VARMAN_VERSION} measurements`}
        </span>
        <Link
          to="/spec"
          className="font-bold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1 shrink-0"
        >
          Full Spec <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

export default HeroDemoCard;
