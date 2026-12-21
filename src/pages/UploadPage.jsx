import { useState, useEffect, useRef, useContext } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../utils/errorHandler';
import api from '../api';
import ImageCompare from '../components/ImageCompare';
import { AuthContext } from '../context/AuthContext';
import { encryptBlob } from '../utils/cryptoVault';
import { cacheImage } from '../utils/vaultDB';
import { FAST_PRESETS, FAST_MODE_SUMMARY, F5_BENCHMARK, LIMITS, VAULT_CRYPTO } from '../data/varmanSpec';
import {
  Shield,
  Upload,
  RefreshCw,
  CheckCircle2,
  Sliders,
  Cpu,
  Zap,
  FileImage,
  XCircle,
  AlertTriangle,
  Lock,
  Trash2,
  EyeOff,
  ArrowRight,
} from 'lucide-react';

const UploadPage = () => {
  const { vaultKey } = useContext(AuthContext);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [protectedUrl, setProtectedUrl] = useState(null);
  const [mode, setMode] = useState('fast'); // Fail-closed default: 'fast'
  const [presetName, setPresetName] = useState('Balanced'); // 'Light' | 'Balanced' | 'Aggressive'
  const [enableGrid, setEnableGrid] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [currentImageId, setCurrentImageId] = useState(null);
  const [vaultSealed, setVaultSealed] = useState(false);

  // Server capabilities state (Fail-closed: default gpuAvailable to false until server explicitly confirms)
  const [gpuAvailable, setGpuAvailable] = useState(false);

  // 409 Conflict fallback consent modal state & focus management refs
  const [showFallbackModal, setShowFallbackModal] = useState(false);
  const proceedButtonRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const lastActiveElementRef = useRef(null);

  // Task & Polling States
  const [status, setStatus] = useState(null); // 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  const [metrics, setMetrics] = useState(null);
  const [processingTimeMs, setProcessingTimeMs] = useState(null);
  const pollInterval = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const fetchCapabilities = async () => {
      try {
        const res = await api.get('/capabilities');
        if (isMounted && res.data) {
          const hasGpu = Boolean(res.data.gpu_available);
          setGpuAvailable(hasGpu);
          // Default to Hard only when the server explicitly confirms GPU is ready
          if (hasGpu) {
            setMode('hard');
          } else {
            setMode('fast');
          }
        }
      } catch (err) {
        // Fail closed: if /capabilities errors, 404s, or network drops, Hard Mode remains strictly disabled
        console.warn("Could not query server capabilities (failing closed to CPU mode):", err);
        if (isMounted) {
          setGpuAvailable(false);
          setMode('fast');
        }
      }
    };
    fetchCapabilities();

    return () => {
      isMounted = false;
      if (pollInterval.current) clearInterval(pollInterval.current);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (protectedUrl) URL.revokeObjectURL(protectedUrl);
    };
  }, [previewUrl, protectedUrl]);

  // Focus management for 409 Fallback Consent Modal
  useEffect(() => {
    if (showFallbackModal) {
      lastActiveElementRef.current = document.activeElement;
      const timer = setTimeout(() => {
        proceedButtonRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else if (lastActiveElementRef.current && typeof lastActiveElementRef.current.focus === 'function') {
      lastActiveElementRef.current.focus();
    }
  }, [showFallbackModal]);

  const handleModalKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelFallback();
    } else if (e.key === 'Tab') {
      if (e.shiftKey) {
        if (document.activeElement === cancelButtonRef.current) {
          e.preventDefault();
          proceedButtonRef.current?.focus();
        }
      } else {
        if (document.activeElement === proceedButtonRef.current) {
          e.preventDefault();
          cancelButtonRef.current?.focus();
        }
      }
    }
  };

  const processSelectedFile = (selectedFile) => {
    if (!selectedFile.type.startsWith('image/')) {
      toast.error("Invalid file format. Please select an image.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (protectedUrl) URL.revokeObjectURL(protectedUrl);

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setProtectedUrl(null);
    setStatus(null);
    setMetrics(null);
    setCurrentImageId(null);
    setVaultSealed(false);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const triggerReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (protectedUrl) URL.revokeObjectURL(protectedUrl);
    setFile(null);
    setPreviewUrl(null);
    setProtectedUrl(null);
    setStatus(null);
    setMetrics(null);
    setCurrentImageId(null);
    setVaultSealed(false);
    if (pollInterval.current) clearInterval(pollInterval.current);
  };

  const handleSelectMode = (newMode) => {
    if (newMode === 'hard' && !gpuAvailable) {
      toast.error("Hard Mode is unavailable: host server has no GPU acceleration.");
      return;
    }
    setMode(newMode);
  };

  const pollImageStatus = (imageId, originalFilename) => {
    pollInterval.current = setInterval(async () => {
      try {
        const res = await api.get(`/images/status/${imageId}`);
        const data = res.data;
        setStatus(data.status);

        if (data.status === 'completed') {
          clearInterval(pollInterval.current);
          setMetrics(data);
          setProcessingTimeMs(data.processing_time_ms);

          try {
            const imgRes = await api.get(`/images/download/${imageId}`, { responseType: 'blob' });
            const plainBlob = imgRes.data;
            const objectUrl = URL.createObjectURL(plainBlob);
            setProtectedUrl(objectUrl);

            // Seal protected output in browser-encrypted zero-knowledge vault
            if (vaultKey && !data.vault_sealed) {
              try {
                const encryptedBuffer = await encryptBlob(vaultKey, plainBlob);
                const encryptedBlob = new Blob([encryptedBuffer]);
                const sealForm = new FormData();
                sealForm.append('vault_blob', encryptedBlob, `${imageId}_vault.enc`);
                await api.post(`/images/${imageId}/vault`, sealForm, {
                  headers: { 'Content-Type': 'multipart/form-data' },
                });
                setVaultSealed(true);
                setMetrics((prev) => (prev ? { ...prev, vault_sealed: true } : prev));
                await cacheImage(imageId, plainBlob, { filename: originalFilename });
              } catch (vaultErr) {
                console.warn('[Vault] Client-side vault sealing skipped:', vaultErr);
              }
            } else if (data.vault_sealed) {
              setVaultSealed(true);
            }

            toast.success("Image protection pipeline completed!");
          } catch (downloadErr) {
            console.error("Failed to download protected image:", downloadErr);
            toast.error(getErrorMessage(downloadErr, "Protection completed, but failed to retrieve result."));
          } finally {
            setUploading(false);
          }
        } else if (data.status === 'failed') {
          clearInterval(pollInterval.current);
          setUploading(false);
          toast.error(getErrorMessage(data.error_message, "Protection task failed."));
        } else if (data.status === 'cancelled') {
          clearInterval(pollInterval.current);
          setUploading(false);
          toast("Protection task was cancelled.", { icon: "ℹ️" });
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 1000);
  };

  const handleProtect = async (options = {}) => {
    const { allowCpuFallback = false } = options;
    if (!file) {
      toast.error("Please select an image first.");
      return;
    }

    const selectedFilename = file.name;
    setUploading(true);
    setStatus('pending');
    setMetrics(null);
    setVaultSealed(false);

    const formData = new FormData();
    formData.append('files', file);
    formData.append('mode', mode);
    formData.append('preset_name', mode === 'hard' ? 'F5' : presetName);
    formData.append('enable_grid', enableGrid ? 'true' : 'false');
    if (allowCpuFallback) {
      formData.append('allow_cpu_fallback', 'true');
    }

    try {
      const res = await api.post('/images/protect', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const queuedImage = res.data[0];
      if (queuedImage && queuedImage.id) {
        setCurrentImageId(queuedImage.id);
        pollImageStatus(queuedImage.id, selectedFilename);
      }
    } catch (err) {
      setUploading(false);
      setStatus('failed');
      console.error("Protection upload failed:", err);
      if (err.response && err.response.status === 409) {
        setShowFallbackModal(true);
      } else if (err.response && err.response.status === 429) {
        toast.error("Server protection queue is full. Please retry in 30 seconds.");
      } else {
        toast.error(getErrorMessage(err, "Failed to submit image protection task."));
      }
    }
  };

  const handleConfirmFallback = () => {
    setShowFallbackModal(false);
    setMode('fast');
    handleProtect({ allowCpuFallback: true });
  };

  const handleCancelFallback = () => {
    setShowFallbackModal(false);
  };

  const handleCancel = async () => {
    if (!currentImageId) return;
    try {
      await api.post(`/images/cancel/${currentImageId}`);
      if (pollInterval.current) clearInterval(pollInterval.current);
      setUploading(false);
      setStatus('cancelled');
      toast.success("Cancellation requested successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to cancel task."));
    }
  };

  return (
    <main className="w-full px-6 md:px-10 py-8 bg-slate-50 min-h-[calc(100vh-64px)] selection:bg-emerald-100">
      {/* Header */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-3">
          <Shield className="w-3.5 h-3.5 text-emerald-600" />
          Varman 4.0 Protection Suite
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Protect a Portrait Photo
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Apply frequency perturbation and landmark disruption to add computational friction against automated face scraping and recognition models.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Upload Dropzone & Controls */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-white rounded-3xl p-8 border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer shadow-sm min-h-[240px] ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
                : file
                ? 'border-slate-300'
                : 'border-slate-300 hover:border-slate-400'
            }`}
            onClick={() => !file && document.getElementById('file-upload').click()}
          >
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="flex flex-col items-center gap-4 w-full">
                <img
                  src={previewUrl}
                  alt="Selected Payload"
                  className="w-40 h-40 object-cover rounded-2xl border border-slate-200 shadow-md"
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 truncate max-w-[200px]">{file.name}</span>
                  <span className="text-[11px] text-slate-500 font-mono">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerReset();
                  }}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline"
                >
                  Change Photo
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="font-bold text-slate-900 text-base">Drop your portrait here</div>
                <p className="text-xs text-slate-500 max-w-xs">
                  {LIMITS.allowedFormatsLabel} up to {LIMITS.maxUploadMb} MB (max {LIMITS.maxDimensionLabel} / {LIMITS.maxMegapixels} MP). Front-facing portraits recommended (&gt;{LIMITS.maxYawDegrees}° yaw reduces landmark accuracy).
                </p>
              </div>
            )}
          </div>

          {/* Privacy & Zero-Retention Guarantee Card */}
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-3xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 uppercase tracking-wider">
                <Lock className="w-4 h-4 text-emerald-700" />
                Your Photo Privacy Guarantee
              </div>
              <Link
                to="/spec#privacy"
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 underline underline-offset-2"
              >
                Privacy Architecture <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-emerald-900/90">
              <div className="bg-white/85 border border-emerald-200/80 rounded-2xl p-3 flex flex-col gap-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Raw Photo Auto-Purged
                </span>
                <span className="text-slate-600 leading-relaxed">
                  Your original photo is deleted from disk as soon as protection finishes, fails, or cancels.
                </span>
              </div>
              <div className="bg-white/85 border border-emerald-200/80 rounded-2xl p-3 flex flex-col gap-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  AES-256-GCM Vault
                </span>
                <span className="text-slate-600 leading-relaxed">
                  {vaultKey
                    ? 'Protected output is encrypted in your browser before storage; plaintext on server is deleted.'
                    : 'Sign in with password to enable browser-side AES-256-GCM encryption for stored outputs.'}
                </span>
              </div>
              <div className="bg-white/85 border border-emerald-200/80 rounded-2xl p-3 flex flex-col gap-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Zero AI Training
                </span>
                <span className="text-slate-600 leading-relaxed">
                  Photos are never used to train models or shared; delete anytime from your Asset Vault.
                </span>
              </div>
            </div>
          </div>

          {/* Engine Mode Selection Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-600" /> Engine Architecture
              </span>
              <span className={`text-xs font-mono font-bold uppercase ${
                mode === 'hard' ? 'text-purple-600' : 'text-emerald-600'
              }`}>
                {mode === 'fast' ? 'Fast (CPU)' : 'Hard (Server GPU)'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Fast Mode (CPU) */}
              <button
                type="button"
                onClick={() => setMode('fast')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1.5 ${
                  mode === 'fast'
                    ? 'border-emerald-600 bg-emerald-50/40 shadow-sm ring-1 ring-emerald-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-600" /> Fast Mode (CPU)
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                    0.8s
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  YuNet micro-warp + Y-DCT visual heuristic ({FAST_MODE_SUMMARY.latencyRangeLabel}). Not LFW-benchmarked for biometric evasion.
                </p>
              </button>

              {/* Hard Mode (Server GPU) */}
              <button
                type="button"
                onClick={() => handleSelectMode('hard')}
                disabled={!gpuAvailable}
                className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1.5 ${
                  !gpuAvailable
                    ? 'border-slate-200 bg-slate-100/60 opacity-60 cursor-not-allowed text-slate-400'
                    : mode === 'hard'
                    ? 'border-purple-600 bg-purple-50/40 shadow-sm ring-1 ring-purple-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-xs font-bold flex items-center gap-1.5 ${
                    !gpuAvailable ? 'text-slate-400' : 'text-slate-900'
                  }`}>
                    <Shield className={`w-3.5 h-3.5 ${!gpuAvailable ? 'text-slate-400' : 'text-purple-600'}`} /> Hard Mode (Server GPU)
                  </span>
                  {gpuAvailable ? (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">
                      2.0s
                    </span>
                  ) : (
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-semibold uppercase">
                      Server GPU Unavailable
                    </span>
                  )}
                </div>
                <p className={`text-[11px] leading-relaxed ${!gpuAvailable ? 'text-slate-400' : 'text-slate-500'}`}>
                  {gpuAvailable
                    ? `Paste-aware ${F5_BENCHMARK.steps}-step EOT-PGD (ArcFace + FaceNet, DiffJPEG Q50–95). LFW Q50: ${F5_BENCHMARK.meanEvasionLabel} mean flip (${F5_BENCHMARK.heldOutEvasionLabel} held-out).`
                    : 'Hard Mode (F5) requires backend CUDA GPU acceleration. Host server is currently CPU-only; Fast Mode is available.'}
                </p>
              </button>
            </div>
          </div>

          {/* Preset Selector Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" /> Disruption Preset
              </span>
              <span className="text-xs font-mono font-bold text-emerald-600">
                {mode === 'hard' ? 'F5 Frontier' : `${presetName} Mode`}
              </span>
            </div>

            {mode === 'fast' ? (
              <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 text-xs font-semibold">
                {['Light', 'Balanced', 'Aggressive'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPresetName(p)}
                    className={`py-2.5 px-3 rounded-xl transition-all ${
                      presetName === p
                        ? 'bg-slate-900 text-white shadow-sm font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-xs text-purple-900">
                <strong>Preset F5 (Coverage Frontier):</strong> ε = {F5_BENCHMARK.epsLabel}, {F5_BENCHMARK.steps} EOT steps, DiffJPEG {F5_BENCHMARK.diffJpegRange}, {F5_BENCHMARK.maskScale}× elliptical mask ({F5_BENCHMARK.maskRadiiLabel}), dual ArcFace/FaceNet surrogates. Benchmarked on {F5_BENCHMARK.pairs} LFW pairs at Q{F5_BENCHMARK.jpegQuality} / {F5_BENCHMARK.farPercent} ({F5_BENCHMARK.wholeSsim.toFixed(4)} whole SSIM, {F5_BENCHMARK.faceSsim.toFixed(4)} face SSIM; subtle grain may be visible at 100% zoom).
              </div>
            )}

            {/* Spec Description */}
            {mode === 'fast' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
                {presetName === 'Light' && (
                  <p><strong>Light (Quality Mode):</strong> Target SSIM ≥ {FAST_PRESETS.Light.targetSsim.toFixed(2)} · {FAST_PRESETS.Light.warpPct}% face-width warp (Phase 2 avg: {FAST_PRESETS.Light.phase2GlobalSsim.toFixed(3)} SSIM, {FAST_PRESETS.Light.phase2Psnr.toFixed(2)} dB, {FAST_PRESETS.Light.phase2LatencyLabel}). {FAST_MODE_SUMMARY.disclaimer}.</p>
                )}
                {presetName === 'Balanced' && (
                  <p><strong>Balanced Preset:</strong> Target SSIM ≥ {FAST_PRESETS.Balanced.targetSsim.toFixed(2)} · {FAST_PRESETS.Balanced.warpPct}% face-width warp (Phase 2 avg: {FAST_PRESETS.Balanced.phase2GlobalSsim.toFixed(3)} SSIM, {FAST_PRESETS.Balanced.phase2Psnr.toFixed(2)} dB, {FAST_PRESETS.Balanced.phase2LatencyLabel}). {FAST_MODE_SUMMARY.disclaimer}.</p>
                )}
                {presetName === 'Aggressive' && (
                  <p><strong>Aggressive Preset:</strong> Target SSIM {FAST_PRESETS.Aggressive.targetSsim.toFixed(2)}–{FAST_MODE_SUMMARY.minRuntimeTargetSsim.toFixed(2)} · {FAST_PRESETS.Aggressive.warpPct}% face-width warp (Phase 2 avg: {FAST_PRESETS.Aggressive.phase2GlobalSsim.toFixed(3)} SSIM, {FAST_PRESETS.Aggressive.phase2Psnr.toFixed(2)} dB, {FAST_PRESETS.Aggressive.phase2LatencyLabel}). {FAST_MODE_SUMMARY.disclaimer}.</p>
                )}
              </div>
            )}

            {/* Optional Grid Checkbox */}
            {mode === 'fast' && (
              <label className="flex items-center gap-3 cursor-pointer select-none text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={enableGrid}
                  onChange={(e) => setEnableGrid(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Enable optional spatial grid layer
              </label>
            )}

            {/* Submit Button */}
            <button
              type="button"
              onClick={() => handleProtect()}
              disabled={!file || uploading}
              className={`w-full font-bold py-4 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-sm text-white disabled:opacity-50 ${
                mode === 'hard'
                  ? 'bg-purple-900 hover:bg-purple-800'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {uploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                  Executing Disruption Pipeline...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 text-emerald-400" />
                  {mode === 'hard' ? 'Run Hard Mode (Server GPU)' : 'Run Fast Mode (CPU)'}
                </>
              )}
            </button>

            {/* In-Flight Cancellation Button */}
            {uploading && currentImageId && (
              <button
                type="button"
                onClick={handleCancel}
                className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold py-2.5 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs"
              >
                <XCircle className="w-4 h-4 text-rose-600" />
                Cancel Protection Task
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Processing Output & Inspection */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {protectedUrl && previewUrl ? (
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Protection Complete
                  </span>
                  {vaultSealed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                      <Lock className="w-3 h-3" /> Original Purged · {VAULT_CRYPTO.cipher} Sealed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                      Original Purged · Unsealed
                    </span>
                  )}
                </div>
                {processingTimeMs != null && (
                  <span className="text-xs font-mono font-bold text-slate-600 shrink-0">
                    {processingTimeMs} ms
                  </span>
                )}
              </div>

              {/* Image Compare Component */}
              <ImageCompare originalUrl={previewUrl} protectedUrl={protectedUrl} />

              {/* Mode & Fallback Indicator Banner */}
              {metrics && (
                <div>
                  {metrics.fallback_occurred ? (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold flex items-center gap-2">
                          <span>Mode: Fast (CPU Fallback)</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">
                            Fallback Active
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800 mt-1">
                          {metrics.fallback_reason || 'Server is CPU-only; user consented to Fast Mode (CPU) fallback.'}
                        </p>
                      </div>
                    </div>
                  ) : metrics.actual_mode === 'hard' ? (
                    <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-start gap-2.5">
                      <Shield className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <div className="font-bold flex items-center justify-between w-full">
                          <span>Mode: Hard (Server GPU)</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-200 text-purple-900 font-bold">
                            F5 Frontier
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2 text-[11px] font-mono text-purple-800">
                          <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-200">
                            Steps: {metrics.eot_steps_executed ?? 25}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-200">
                            ε: 8/255
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-200">
                            α: {metrics.alpha_step ?? 0.0045}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-200">
                            Scale: {metrics.mask_scale ?? 1.15}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-200">
                            w_fn: {metrics.w_fn ?? 1.0}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold">Mode: Fast (CPU)</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-200 text-emerald-900 font-semibold">
                        Preset: {metrics.preset_name || presetName}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Metrics Summary Chips */}
              {metrics && (
                <div className="grid grid-cols-4 gap-2 pt-1 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Global SSIM</div>
                    <div className="font-mono font-bold text-emerald-600">
                      {metrics.ssim_score != null ? metrics.ssim_score.toFixed(4) : 'N/A'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">
                      {metrics.face_ssim_score != null ? 'Face SSIM' : 'PSNR'}
                    </div>
                    <div className="font-mono font-bold text-slate-900">
                      {metrics.face_ssim_score != null
                        ? metrics.face_ssim_score.toFixed(4)
                        : metrics.psnr_score != null
                        ? `${metrics.psnr_score.toFixed(1)} dB`
                        : 'N/A'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Actual Mode</div>
                    <div className={`font-mono font-bold uppercase ${
                      metrics.actual_mode === 'hard'
                        ? 'text-purple-700'
                        : metrics.fallback_occurred
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}>
                      {metrics.actual_mode || metrics.mode || mode}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Guardrail</div>
                    <div className="font-mono font-bold text-emerald-600">
                      {metrics.guardrail_satisfied ? 'Passed' : 'Adjusted'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center min-h-[480px] gap-4">
              {uploading ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin"></div>
                  <h3 className="font-bold text-slate-900 text-lg">
                    {status === 'pending' ? 'Queued for Protection' : 'Processing Portrait'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    {mode === 'hard'
                      ? 'Executing server GPU paste-aware EOT-PGD optimization across ArcFace and FaceNet surrogate networks...'
                      : 'Executing YuNet landmark detection, micro-warping, Y-channel DCT perturbation, and guardrail verification...'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <FileImage className="w-8 h-8" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">No Protection Result Yet</h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Select a photo on the left, choose your architecture mode (Fast Mode CPU or Hard Mode Server GPU), and click to start protection.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 409 Fallback Consent Modal */}
      {showFallbackModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fallback-modal-title"
          aria-describedby="fallback-modal-desc"
          onKeyDown={handleModalKeyDown}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="fallback-modal-title" className="text-base font-bold text-slate-900">
                  Server GPU Acceleration Required
                </h3>
                <p className="text-xs text-slate-500">HTTP 409 Conflict: Host is CPU-Only</p>
              </div>
            </div>

            <p id="fallback-modal-desc" className="text-xs text-slate-600 leading-relaxed">
              Hard Mode (F5) uses {F5_BENCHMARK.steps}-step paste-aware EOT-PGD across dual surrogate neural networks (benchmarked at {F5_BENCHMARK.meanEvasionLabel} mean LFW Q{F5_BENCHMARK.jpegQuality} flip), which strictly requires backend CUDA GPU acceleration.
              <br /><br />
              The backend host is currently <strong>CPU-only</strong>. Fast Mode (CPU) applies a sub-second visual heuristic (YuNet warp + Y-DCT) that has <strong>not</strong> been LFW-benchmarked for biometric evasion. Consent to proceed with Fast Mode?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={handleCancelFallback}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                Cancel
              </button>
              <button
                ref={proceedButtonRef}
                type="button"
                onClick={handleConfirmFallback}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-400" /> Proceed with Fast Mode
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default UploadPage;
