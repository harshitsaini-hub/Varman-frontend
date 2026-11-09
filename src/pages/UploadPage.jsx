import { useState, useEffect, useRef, useContext } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../utils/errorHandler';
import api from '../api';
import ImageCompare from '../components/ImageCompare';
import { AuthContext } from '../context/AuthContext';
import { Shield, Upload, RefreshCw, CheckCircle2, Sliders, Cpu, Zap, FileImage, XCircle } from 'lucide-react';

const UploadPage = () => {
  const { user } = useContext(AuthContext);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [protectedUrl, setProtectedUrl] = useState(null);
  const [mode, setMode] = useState('fast'); // 'fast' | 'hard'
  const [presetName, setPresetName] = useState('Balanced'); // 'Light' | 'Balanced' | 'Aggressive'
  const [enableGrid, setEnableGrid] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [currentImageId, setCurrentImageId] = useState(null);

  // Task & Polling States
  const [status, setStatus] = useState(null); // 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  const [metrics, setMetrics] = useState(null);
  const [processingTimeMs, setProcessingTimeMs] = useState(null);
  const pollInterval = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (protectedUrl) URL.revokeObjectURL(protectedUrl);
      if (pollInterval.current) clearInterval(pollInterval.current);
    };
  }, [previewUrl, protectedUrl]);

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
    if (pollInterval.current) clearInterval(pollInterval.current);
  };

  const pollImageStatus = (imageId) => {
    pollInterval.current = setInterval(async () => {
      try {
        const res = await api.get(`/images/status/${imageId}`);
        const data = res.data;
        setStatus(data.status);

        if (data.status === 'completed') {
          clearInterval(pollInterval.current);
          setUploading(false);
          setMetrics(data);
          setProcessingTimeMs(data.processing_time_ms);

          // Fetch protected image blob
          const imgRes = await api.get(`/images/download/${imageId}`, { responseType: 'blob' });
          const objectUrl = URL.createObjectURL(imgRes.data);
          setProtectedUrl(objectUrl);
          toast.success("Image protection pipeline completed!");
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

  const handleProtect = async () => {
    if (!file) {
      toast.error("Please select an image first.");
      return;
    }

    setUploading(true);
    setStatus('processing');
    setMetrics(null);

    const formData = new FormData();
    formData.append('files', file);
    formData.append('mode', mode);
    formData.append('preset_name', mode === 'hard' ? 'F5' : presetName);
    formData.append('enable_grid', enableGrid ? 'true' : 'false');

    try {
      const res = await api.post('/images/protect', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const queuedImage = res.data[0];
      if (queuedImage && queuedImage.id) {
        setCurrentImageId(queuedImage.id);
        pollImageStatus(queuedImage.id);
      }
    } catch (err) {
      setUploading(false);
      setStatus('failed');
      console.error("Protection upload failed:", err);
      if (err.response && err.response.status === 429) {
        toast.error("Server protection queue is full. Please retry in 30 seconds.");
      } else {
        toast.error(getErrorMessage(err, "Failed to submit image protection task."));
      }
    }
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
          Protect Portrait Against AI Deepfakes
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Apply adversarial frequency perturbation and landmark disruption to protect personal portraits against automated scraping and facial recognition models.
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
                  Supports JPEG, PNG, WebP up to 15MB. Clear front-facing portrait recommended.
                </p>
              </div>
            )}
          </div>

          {/* Engine Mode Selection Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-600" /> Engine Architecture
              </span>
              <span className="text-xs font-mono font-bold text-emerald-600 uppercase">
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
                  Lightweight spatial-frequency perturbation. Universally supported across all host environments.
                </p>
              </button>

              {/* Hard Mode (Server GPU) */}
              <button
                type="button"
                onClick={() => setMode('hard')}
                className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1.5 ${
                  mode === 'hard'
                    ? 'border-purple-600 bg-purple-50/40 shadow-sm ring-1 ring-purple-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-purple-600" /> Hard Mode (Server GPU)
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">
                    2.0s
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Authoritative paste-aware EOT-PGD dual-surrogate perturbation targeting ArcFace & FaceNet. Requires backend GPU acceleration.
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
                <strong>Preset F5 (Coverage Frontier):</strong> ε = 8/255, 25 EOT steps, dynamic 1.15x elliptical mask (48×57), dual ArcFace/FaceNet surrogates with straight-through rounding.
              </div>
            )}

            {/* Spec Description */}
            {mode === 'fast' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
                {presetName === 'Light' && (
                  <p><strong>Light (Quality Mode):</strong> SSIM Target ≥ 0.95. Sub-pixel landmark warp (0.5% face width). Maximum visual fidelity for clean portraits.</p>
                )}
                {presetName === 'Balanced' && (
                  <p><strong>Balanced Preset:</strong> SSIM Target ≥ 0.90. Standard landmark warp (1.5% face width). Optimal balance of visual quality and disruption.</p>
                )}
                {presetName === 'Aggressive' && (
                  <p><strong>Aggressive Preset:</strong> SSIM Target 0.85–0.90. High-intensity perturbation (2.5% face width warp & DCT shift).</p>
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
              onClick={handleProtect}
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
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Protection Complete
                </span>
                {processingTimeMs && (
                  <span className="text-xs font-mono font-bold text-slate-600">
                    {processingTimeMs} ms
                  </span>
                )}
              </div>

              {/* Image Compare Component */}
              <ImageCompare originalUrl={previewUrl} protectedUrl={protectedUrl} />

              {/* Metrics Summary Chips */}
              {metrics && (
                <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">SSIM</div>
                    <div className="font-mono font-bold text-emerald-600">
                      {metrics.ssim_score?.toFixed(4) || 'N/A'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">PSNR</div>
                    <div className="font-mono font-bold text-slate-900">
                      {metrics.psnr_score?.toFixed(1) || 'N/A'} dB
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Mode</div>
                    <div className="font-mono font-bold text-purple-700 uppercase">
                      {metrics.mode || mode}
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
                  <h3 className="font-bold text-slate-900 text-lg">Processing Portrait</h3>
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
    </main>
  );
};

export default UploadPage;
