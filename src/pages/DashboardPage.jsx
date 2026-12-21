import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { AuthContext } from '../context/AuthContext';
import { FAST_MODE_SUMMARY, VAULT_CRYPTO } from '../data/varmanSpec';
import { 
  Shield, 
  CheckCircle2, 
  FileImage, 
  Plus, 
  Folder, 
  Clock, 
  Activity, 
  Zap, 
  ChevronRight, 
  HardDrive, 
  Lock, 
  BarChart3, 
  Layers, 
  Sparkles,
  ArrowRight,
  X 
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [recentImages, setRecentImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return sessionStorage.getItem('varman_onboarding_dismissed') !== 'true';
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, imagesRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/images/list'),
        ]);
        setStats(summaryRes.data);
        const list = imagesRes.data?.images || imagesRes.data || [];
        setRecentImages(list.slice(0, 6));
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const displayName = user?.display_name || (user?.email ? user.email.split('@')[0] : 'Operator');

  const handleDismissOnboarding = () => {
    sessionStorage.setItem('varman_onboarding_dismissed', 'true');
    setShowOnboarding(false);
  };

  const formatMB = (bytes) => {
    if (!bytes) return '0 MB';
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <main className="w-full px-6 md:px-10 py-8 bg-slate-50 min-h-[calc(100vh-64px)] selection:bg-emerald-100 font-sans">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Protection Console Active
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time protection metrics, storage health, and engine statistics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/upload"
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-3 rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            Protect New Photo
          </Link>
        </div>
      </div>

      {/* Interactive Onboarding Banner for New Users */}
      {showOnboarding && (
        <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-xl mb-8 relative overflow-hidden border border-slate-800">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold tracking-tight">Getting Started in 3 Simple Steps</h3>
                <p className="text-xs text-slate-400 mt-0.5">Add practical computational friction against automated face scraping and recognition pipelines.</p>
              </div>
            </div>
            <button
              onClick={handleDismissOnboarding}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
              title="Dismiss onboarding banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-800/90 border border-slate-700/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">1</div>
                <span className="text-xs font-bold text-white">Upload Portrait Photo</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Select any photo containing facial geometry to protect against web scrapers.
              </p>
              <Link to="/upload" className="mt-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5">
                Go to Protect Console <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-slate-800/90 border border-slate-700/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">2</div>
                <span className="text-xs font-bold text-white">Apply YuNet Disruption</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Choose Fast Mode (CPU: Light, Balanced, Aggressive) for sub-second visual heuristics, or Hard Mode (F5 · GPU) when available.
              </p>
              <span className="text-xs font-mono text-emerald-400 font-semibold">Fast Mode SSIM Target ≥ {FAST_MODE_SUMMARY.minRuntimeTargetSsim.toFixed(2)}</span>
            </div>

            <div className="bg-slate-800/90 border border-slate-700/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">3</div>
                <span className="text-xs font-bold text-white">Download & Share Safely</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Seal protected photos inside your browser-encrypted {VAULT_CRYPTO.cipher} vault before downloading and sharing.
              </p>
              <Link to="/gallery" className="mt-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5">
                Open Asset Vault <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {/* Stat 1 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Protected Photos</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">
            {loading ? '...' : stats?.completed_images || 0}
          </div>
          <div className="flex items-center gap-1 mt-2 text-xs text-emerald-600 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Stored securely in vault</span>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Avg Visual SSIM</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">
            {loading ? '...' : stats?.avg_ssim != null ? stats.avg_ssim.toFixed(4) : '—'}
          </div>
          <div className="flex items-center gap-1 mt-2 text-xs text-slate-500 font-medium">
            <span>Fast Mode target: SSIM ≥ {FAST_MODE_SUMMARY.minRuntimeTargetSsim.toFixed(3)} · <Link to="/spec" className="text-emerald-700 hover:underline font-semibold">Spec</Link></span>
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Avg PSNR Ratio</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">
            {loading ? '...' : stats?.avg_psnr != null ? `${stats.avg_psnr.toFixed(1)} dB` : '—'}
          </div>
          <div className="flex items-center gap-1 mt-2 text-xs text-slate-500 font-medium">
            <span>Human visual transparent threshold</span>
          </div>
        </div>

        {/* Stat 4 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Total Compute Time</span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono">
            {loading
              ? '...'
              : stats?.total_processing_time_ms != null
                ? `${(stats.total_processing_time_ms / 1000).toFixed(1)}s`
                : '—'}
          </div>
          <div className="flex items-center gap-1 mt-2 text-xs text-slate-500 font-medium">
            <span>Cumulative protection runtime</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Disruption Breakdown & Vault Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Disruption Efficacy Breakdown (Col 7) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Disruption Efficacy & Metrics</h3>
                  <p className="text-xs text-slate-500">YuNet Landmark & Y-Channel DCT Frequency Breakdown</p>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {loading
                  ? '...'
                  : stats
                    ? `${stats.completed_images ?? 0} / ${stats.total_images ?? 0} Completed`
                    : 'Unavailable'}
              </span>
            </div>

            <div className="space-y-5 text-xs">
              {/* Metric 1 */}
              <div>
                <div className="flex justify-between items-center mb-1.5 font-bold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-500" /> Facial Landmark Shift (Δpx)
                  </span>
                  <span className="font-mono text-slate-900">
                    {stats?.avg_landmark_shift_delta_px != null
                      ? `${stats.avg_landmark_shift_delta_px.toFixed(1)}px Shift`
                      : 'Per-image only (see Vault)'}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{
                      width:
                        stats?.avg_landmark_shift_delta_px != null
                          ? `${Math.min(100, (stats.avg_landmark_shift_delta_px / 5) * 100)}%`
                          : '0%',
                    }}
                  ></div>
                </div>
              </div>

              {/* Metric 2 */}
              <div>
                <div className="flex justify-between items-center mb-1.5 font-bold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-slate-500" /> Y-DCT Energy Ratio (Y-NPR · Heuristic)
                  </span>
                  <span className="font-mono text-slate-900">
                    {stats?.avg_y_npr != null
                      ? `${stats.avg_y_npr.toFixed(1)}% Y-NPR Ratio`
                      : 'Per-image only (see Vault)'}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-900 h-full rounded-full"
                    style={{
                      width:
                        stats?.avg_y_npr != null
                          ? `${Math.min(100, Math.max(0, stats.avg_y_npr))}%`
                          : '0%',
                    }}
                  ></div>
                </div>
              </div>

              {/* Metric 3 */}
              <div>
                <div className="flex justify-between items-center mb-1.5 font-bold">
                  <span className="text-slate-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Human Visual Transparency (Mean SSIM)
                  </span>
                  <span className="font-mono text-emerald-600">
                    {stats?.avg_ssim != null
                      ? `${stats.avg_ssim.toFixed(4)} (${stats.avg_ssim >= 0.9 ? '≥ 0.900' : '< 0.900'})`
                      : 'No completed jobs yet'}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{
                      width:
                        stats?.avg_ssim != null
                          ? `${Math.min(100, Math.max(0, stats.avg_ssim * 100))}%`
                          : '0%',
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Visual/frequency telemetry only — not biometric evasion rates</span>
            <Link to="/spec" className="font-semibold text-emerald-700 hover:underline">See LFW Q50 Benchmarks</Link>
          </div>
        </div>

        {/* Vault Storage & Health Card (Col 5) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-5">
              <div className="p-2 rounded-xl bg-slate-900 text-white">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Vault Storage & Health</h3>
                <p className="text-xs text-slate-500">Disk Consumption & AES-256 Vault Status</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-4">
              <div>
                <div className="text-[10px] font-mono text-slate-400 uppercase font-bold">Original Storage</div>
                <div className="text-base font-extrabold font-mono text-slate-900 mt-1">
                  {formatMB(stats?.total_original_bytes)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-400 uppercase font-bold">Protected Storage</div>
                <div className="text-base font-extrabold font-mono text-emerald-600 mt-1">
                  {formatMB(stats?.total_protected_bytes)}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900">{VAULT_CRYPTO.cipher} Client Sealing</div>
                  <div className="text-[11px] text-slate-500">{VAULT_CRYPTO.kdf} ({VAULT_CRYPTO.pbkdf2ShortLabel} {VAULT_CRYPTO.hash} rounds) · Key stays in browser</div>
                </div>
              </div>
              <Link to="/spec#privacy" className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200 hover:bg-emerald-100 shrink-0">
                Privacy Spec
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <Link
              to="/gallery"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Folder className="w-4 h-4 text-emerald-400" />
              Manage Vault Assets
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Operations Section */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <FileImage className="w-5 h-5 text-slate-700" />
            <h3 className="text-base font-bold text-slate-900">Recent Protection Operations</h3>
          </div>
          <Link to="/gallery" className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1">
            View Vault <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {recentImages.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No protected images in vault yet. Click "Protect New Photo" to start.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {recentImages.map((img) => (
              <div key={img.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div className="truncate pr-2">
                  <div className="text-xs font-bold text-slate-900 truncate">{img.original_filename}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {img.preset_name || '—'}{img.actual_mode ? ` (${img.actual_mode})` : ''} • SSIM {img.ssim_score != null ? img.ssim_score.toFixed(4) : '—'}
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 capitalize ${
                  img.status === 'completed'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : img.status === 'failed'
                    ? 'bg-red-100 text-red-800 border-red-200'
                    : img.status === 'cancelled'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-slate-200 text-slate-700 border-slate-300'
                }`}>
                  {img.status === 'completed' ? (img.vault_sealed ? 'Sealed' : 'Protected') : (img.status || 'Unknown')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default DashboardPage;
