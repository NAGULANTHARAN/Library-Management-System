import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import { Skeleton } from '../../components/common/Skeleton';
import {
  Database,
  DownloadCloud,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Languages,
  RotateCcw,
  Link2
} from 'lucide-react';
import toast from 'react-hot-toast';

const LITERARY_CATEGORIES = [
  'Love & Romance', 'Heartbreak & Breakup', 'Unrequited Love', 'First Love', 'Lost Love',
  'Second Chance Romance', 'Long-Distance Relationships', 'Emotional Fiction', 'Tragic Romance',
  'Philosophical Fiction', 'Psychological Fiction', 'Loneliness & Isolation', 'Friendship',
  'Family & Relationships', 'Life Stories', 'Self-Discovery Stories', 'Healing & Hope',
  'Sacrifice & Humanity', 'Meaningful Short Stories', 'Classic Romantic Novels',
  'Contemporary Fiction', 'Inspirational Fiction', 'Coming-of-Age Stories',
  'Mystery & Thriller', 'Adventure Fiction', 'Fantasy Fiction'
];

export const BookSourcesPage = () => {
  const [stats, setStats] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSource, setSelectedSource] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [customLimit, setCustomLimit] = useState(100);
  const [customQuery, setCustomQuery] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const pollRef = useRef(null);

  const fetchAll = async () => {
    try {
      const [statsRes, statusRes, histRes] = await Promise.all([
        api.get('/admin/books/statistics'),
        api.get('/admin/books/import-status'),
        api.get('/admin/books/import-history?limit=15')
      ]);
      if (statsRes.data.success) setStats(statsRes.data.data);
      if (statusRes.data.success) setActiveJob(statusRes.data.data);
      if (histRes.data.success) setHistory(histRes.data.data || []);

      if (statusRes.data?.data && ['pending', 'in_progress'].includes(statusRes.data.data.status)) {
        startPolling(statusRes.data.data.jobId);
      }
    } catch {
      toast.error('Failed to load Book Sources telemetry');
    } finally {
      setLoading(false);
    }
  };

  const startPolling = (jobId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get('/admin/books/import-status', { params: { jobId } });
        if (res.data.success && res.data.data) {
          const j = res.data.data;
          setActiveJob(j);
          if (['completed', 'failed', 'cancelled'].includes(j.status)) {
            clearInterval(pollRef.current);
            pollRef.current = null;
            fetchAll();
            toast.success(`Job ${j.jobId} finished (${j.status})`);
          }
        }
      } catch {
        clearInterval(pollRef.current);
      }
    }, 2000);
  };

  useEffect(() => {
    fetchAll();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const triggerImport = async (limitVal) => {
    setBusyAction(`import_${limitVal}`);
    try {
      const res = await api.post('/admin/books/import', {
        limit: limitVal,
        source: selectedSource,
        category: selectedCategory,
        language: selectedLanguage,
        query: customQuery.trim()
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setActiveJob(res.data.data);
        startPolling(res.data.jobId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import trigger failed');
    } finally {
      setBusyAction('');
    }
  };

  const handleSyncAll = async () => {
    setBusyAction('sync');
    try {
      const res = await api.post('/admin/books/sync');
      if (res.data.success) {
        toast.success(res.data.message);
        setTimeout(fetchAll, 1500);
      }
    } catch {
      toast.error('Failed to start sync');
    } finally {
      setBusyAction('');
    }
  };

  const handleRetryFailed = async () => {
    setBusyAction('retry');
    try {
      const res = await api.post('/admin/books/retry-failed');
      if (res.data.success) {
        toast.success(res.data.message);
        fetchAll();
      }
    } catch {
      toast.error('Retry failed');
    } finally {
      setBusyAction('');
    }
  };

  const handleVerifyLinks = async () => {
    setBusyAction('verify');
    try {
      const res = await api.post('/admin/books/verify-all', { limit: 30 });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchAll();
      }
    } catch {
      toast.error('Link verification failed');
    } finally {
      setBusyAction('');
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-3xl" />
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Total Active Books', value: stats?.totalBooks || 0, icon: BookOpen, cls: 'text-emerald-700 bg-emerald-50' },
    { label: 'English Books (en)', value: stats?.englishBooks || 0, icon: Languages, cls: 'text-indigo-700 bg-indigo-50' },
    { label: 'Love & Romance', value: stats?.romanceBooks || 0, icon: BookOpen, cls: 'text-rose-700 bg-rose-50' },
    { label: 'Heartbreak & Lost Love', value: stats?.heartbreakBooks || 0, icon: AlertCircle, cls: 'text-pink-700 bg-pink-50' },
    { label: 'Philosophical Fiction', value: stats?.philosophicalBooks || 0, icon: Database, cls: 'text-violet-700 bg-violet-50' },
    { label: 'Emotional Fiction', value: stats?.emotionalBooks || 0, icon: BookOpen, cls: 'text-amber-700 bg-amber-50' },
    { label: 'Short Stories', value: stats?.shortStoriesBooks || 0, icon: BookOpen, cls: 'text-teal-700 bg-teal-50' },
    { label: 'Fully Readable Books', value: stats?.fullyReadableBooks || 0, icon: ShieldCheck, cls: 'text-emerald-700 bg-emerald-50' },
    { label: 'Downloadable Books', value: stats?.downloadableBooks || 0, icon: DownloadCloud, cls: 'text-blue-700 bg-blue-50' },
    { label: 'Duplicates Skipped', value: stats?.duplicatesSkipped || 0, icon: RefreshCw, cls: 'text-cyan-700 bg-cyan-50' },
    { label: 'Failed Imports', value: stats?.failedImports || 0, icon: AlertCircle, cls: 'text-red-700 bg-red-50' },
    { label: 'Removed / Archived', value: stats?.removedOrArchivedBooks || 0, icon: AlertCircle, cls: 'text-orange-700 bg-orange-50' },
    { label: 'Active Providers', value: stats?.activeProvidersCount || 0, icon: CheckCircle2, cls: 'text-emerald-800 bg-emerald-50' },
    { label: 'Invalid URLs', value: stats?.invalidUrls || 0, icon: Link2, cls: 'text-slate-700 bg-slate-100' },
    {
      label: 'Last Successful Sync',
      value: stats?.lastSuccessfulSync ? new Date(stats.lastSuccessfulSync).toLocaleDateString() : 'Never',
      icon: RefreshCw,
      cls: 'text-emerald-700 bg-emerald-50'
    }
  ];

  const isJobRunning = activeJob && ['pending', 'in_progress'].includes(activeJob.status);
  const progressPct = activeJob && activeJob.totalRequested > 0
    ? Math.min(100, Math.round(((activeJob.insertedCount + activeJob.updatedCount) / activeJob.totalRequested) * 100))
    : 0;

  return (
    <PageTransition className="space-y-8">
      <PageHeader
        eyebrow="Open-Access Digital Library Engine"
        title="Book Sources & Integration"
        subtitle="Import, deduplicate, verify copyright & URLs, and synchronize open-access books into MongoDB Atlas."
        actions={
          <button onClick={fetchAll} className="btn-secondary">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Metrics</span>
          </button>
        }
      />

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="bg-white p-4 rounded-3xl border border-[#E2E8E4] shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-slate-500">{c.label}</span>
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${c.cls}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-bold font-editorial text-[#172B24]">{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Active Import Progress */}
      {activeJob && (
        <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D8C72]">
                {isJobRunning ? 'Live Import Progress' : 'Latest Import Job'}
              </span>
              <h3 className="text-sm font-bold text-[#172B24]">
                {activeJob.jobId} — {activeJob.currentStage || activeJob.status}
              </h3>
            </div>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
              activeJob.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
              activeJob.status === 'failed' ? 'bg-red-100 text-red-700' :
              'bg-amber-100 text-amber-800'
            }`}>
              {activeJob.status.toUpperCase()} ({progressPct}%)
            </span>
          </div>

          <div className="h-2.5 w-full bg-[#F7F8F4] rounded-full overflow-hidden border border-[#E2E8E4]">
            <div className="h-full bg-[#2D8C72] transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            <span>Inserted: <strong className="text-emerald-700">{activeJob.insertedCount}</strong></span>
            <span>Updated: <strong className="text-blue-700">{activeJob.updatedCount}</strong></span>
            <span>Duplicates Skipped: <strong>{activeJob.duplicateCount || activeJob.skippedCount}</strong></span>
            <span>Filtered (Academic/Rights): <strong>{activeJob.filteredOutCount || 0}</strong></span>
            <span>Failed: <strong className="text-red-600">{activeJob.failedCount}</strong></span>
          </div>
        </div>
      )}

      {/* Import & Synchronization Controls */}
      <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm space-y-5">
        <h2 className="text-lg font-bold font-editorial text-[#172B24]">Import & Synchronization Controls</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Select Source</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs"
            >
              <option value="all">All Approved English Sources</option>
              <option value="gutendex">Gutendex API</option>
              <option value="gutenberg">Project Gutenberg (Official Catalog + OPDS)</option>
              <option value="standard_ebooks">Standard Ebooks</option>
              <option value="wikisource">English Wikisource</option>
              <option value="internet_archive">Internet Archive (Pre-1929 Public Domain)</option>
              <option value="open_library">Open Library (Metadata Enrichment)</option>
              <option value="google_books">Google Books (Authorized/Preview)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Select Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs"
            >
              <option value="all">All Storytelling Categories (26)</option>
              {LITERARY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Language Policy</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs"
            >
              <option value="en">English Only (en)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Custom Limit / Keyword</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="1000"
                value={customLimit}
                onChange={(e) => setCustomLimit(e.target.value)}
                className="w-24 px-3 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs"
              />
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Optional keyword..."
                className="flex-1 px-3 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={() => triggerImport(parseInt(customLimit, 10) || 100)}
            disabled={isJobRunning || Boolean(busyAction)}
            className="px-4 py-2.5 bg-[#174C3C] hover:bg-[#0F3328] text-white rounded-2xl text-xs font-bold disabled:opacity-50"
          >
            Import Books ({customLimit})
          </button>

          <button
            onClick={() => triggerImport(100)}
            disabled={isJobRunning || Boolean(busyAction)}
            className="px-4 py-2.5 bg-[#2D8C72] hover:bg-[#174C3C] text-white rounded-2xl text-xs font-bold disabled:opacity-50"
          >
            Import 100 Books
          </button>

          <button
            onClick={() => triggerImport(500)}
            disabled={isJobRunning || Boolean(busyAction)}
            className="px-4 py-2.5 bg-[#E9B44C] hover:bg-[#d8a135] text-[#172B24] rounded-2xl text-xs font-bold disabled:opacity-50"
          >
            Import 500 Books
          </button>

          <button
            onClick={handleSyncAll}
            disabled={Boolean(busyAction)}
            className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-[#174C3C] border border-[#2D8C72]/30 rounded-2xl text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
            <span>Sync All Sources</span>
          </button>

          <button
            onClick={handleRetryFailed}
            disabled={Boolean(busyAction)}
            className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-[#E2E8E4] rounded-2xl text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Failed Imports</span>
          </button>

          <button
            onClick={handleVerifyLinks}
            disabled={Boolean(busyAction)}
            className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-[#E2E8E4] rounded-2xl text-xs font-bold flex items-center gap-1.5"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Verify Book Links</span>
          </button>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm">
          <h3 className="text-base font-bold font-editorial text-[#172B24] mb-4">Books by Source Provider</h3>
          <div className="space-y-2">
            {(stats?.providerBreakdown || []).map((p) => (
              <div key={p.provider} className="flex items-center justify-between text-xs py-2 border-b border-[#E2E8E4]/50">
                <span className="font-semibold capitalize text-[#172B24]">{p.provider.replace(/_/g, ' ')}</span>
                <span className="font-mono font-bold text-[#174C3C] bg-emerald-50 px-2.5 py-0.5 rounded-full">{p.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm">
          <h3 className="text-base font-bold font-editorial text-[#172B24] mb-4">Evaluated External Sources (Compliance Audit)</h3>
          <div className="space-y-2.5">
            {(stats?.evaluatedExternalSources || []).map((src) => (
              <div key={src.name} className="p-3 rounded-2xl bg-[#F7F8F4] border border-[#E2E8E4] text-xs">
                <div className="flex items-center justify-between font-bold text-[#172B24]">
                  <span>{src.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {src.integrated ? 'Integrated' : 'Skipped / Reference Only'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{src.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Import & Sync History */}
      <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm">
        <h3 className="text-base font-bold font-editorial text-[#172B24] mb-4">Synchronization & Import History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-[#F7F8F4] text-[10px] uppercase font-bold text-[#172B24]">
              <tr>
                <th className="py-3 px-4">Job ID</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Inserted</th>
                <th className="py-3 px-4">Updated</th>
                <th className="py-3 px-4">Duplicates</th>
                <th className="py-3 px-4">Failed</th>
                <th className="py-3 px-4">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E4]/60">
              {history.map((h) => (
                <tr key={h.jobId}>
                  <td className="py-2.5 px-4 font-mono text-[11px]">{h.jobId}</td>
                  <td className="py-2.5 px-4 capitalize">{h.importType}</td>
                  <td className="py-2.5 px-4 font-bold">{h.status}</td>
                  <td className="py-2.5 px-4 text-emerald-700 font-bold">{h.insertedCount}</td>
                  <td className="py-2.5 px-4 text-blue-700">{h.updatedCount}</td>
                  <td className="py-2.5 px-4">{h.duplicateCount || h.skippedCount}</td>
                  <td className="py-2.5 px-4 text-red-600">{h.failedCount}</td>
                  <td className="py-2.5 px-4 text-[11px]">{new Date(h.startedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
};
