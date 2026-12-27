import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  BookOpen,
  ShieldCheck,
  DownloadCloud,
  Users,
  Tags,
  Heart,
  FileText,
  Globe,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid
} from 'recharts';
import { Link } from 'react-router-dom';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import { Skeleton } from '../../components/common/Skeleton';

const COLORS = ['#143D30', '#257A63', '#E5A93B', '#38997E', '#1E5A47', '#CF9327'];

export const AdminDashboardPage = () => {
  const [dashData, setDashData] = useState(null);
  const [libStats, setLibStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const [dashRes, bookStatsRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/admin/books/statistics').catch(() => ({ data: { success: false } }))
      ]);
      if (dashRes.data.success) setDashData(dashRes.data);
      if (bookStatsRes.data.success) setLibStats(bookStatsRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  const stats = dashData?.stats || {};
  const charts = dashData?.charts || {};

  const statCards = [
    { title: 'Active Digital Books', value: libStats?.totalBooks ?? stats.totalBooks ?? 0, icon: BookOpen, color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { title: 'Fully Readable Books', value: libStats?.fullyReadableBooks || 0, icon: ShieldCheck, color: 'text-teal-700', bg: 'bg-teal-50' },
    { title: 'Downloadable eBooks', value: libStats?.downloadableBooks || 0, icon: DownloadCloud, color: 'text-blue-700', bg: 'bg-blue-50' },
    { title: 'Registered Readers', value: stats.registeredUsers || 0, icon: Users, color: 'text-indigo-700', bg: 'bg-indigo-50' },
    { title: 'Love & Romance', value: libStats?.romanceBooks || 0, icon: Heart, color: 'text-rose-700', bg: 'bg-rose-50' },
    { title: 'Short Stories', value: libStats?.shortStoriesBooks || 0, icon: FileText, color: 'text-amber-700', bg: 'bg-amber-50' },
    { title: 'Story Categories', value: libStats?.totalCategories || 0, icon: Tags, color: 'text-emerald-800', bg: 'bg-emerald-50' },
    { title: 'Active Sources', value: libStats?.activeProvidersCount || 0, icon: Globe, color: 'text-cyan-700', bg: 'bg-cyan-50' }
  ];

  const topCategoriesChart = (libStats?.categoryBreakdown || charts.categoryDistribution || [])
    .slice(0, 7)
    .map((c) => ({ name: c.category || c.name, value: c.count ?? c.value }));

  return (
    <PageTransition className="space-y-8">
      <PageHeader
        eyebrow="Readsify Core"
        title="Digital Library Overview"
        subtitle="Live English storytelling holdings, verified reading formats, and reader telemetry synchronized with MongoDB Atlas."
        actions={
          <>
            <Link to="/admin/book-sources" className="btn-accent">
              Book Sources & Sync
            </Link>
            <Link to="/admin/books" className="btn-primary">
              Manage Books
            </Link>
            <Link to="/admin/members" className="btn-secondary">
              Members
            </Link>
          </>
        }
      />

      {/* 8 Live Digital Library Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="bg-white p-5 rounded-3xl border border-[#E2E8E4] shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{c.title}</span>
                <div className={`w-8 h-8 rounded-xl ${c.bg} flex items-center justify-center ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold font-editorial text-[#172B24]">{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Categories Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-editorial font-bold text-lg text-[#172B24]">Top Storytelling Categories</h3>
              <p className="text-xs text-slate-500">Real catalog distribution across active English titles</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCategoriesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F4F1" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} interval={0} angle={-10} textAnchor="end" height={46} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#174C3C', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="value" fill="#2D8C72" name="Books" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution Pie */}
        <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-editorial font-bold text-lg text-[#172B24]">Catalog Share</h3>
            <p className="text-xs text-slate-500">Balance across primary genres</p>
          </div>
          <div className="h-56 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topCategoriesChart}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {topCategoriesChart.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#174C3C', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 justify-center">
            {topCategoriesChart.map((entry, idx) => (
              <span key={idx} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span>{entry.name} ({entry.value})</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recently Added Digital Titles */}
      <div className="bg-white p-6 rounded-3xl border border-[#E2E8E4] shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-editorial font-bold text-lg text-[#172B24]">Recently Added to Catalog</h3>
          <Link to="/admin/books" className="text-xs font-semibold text-[#2D8C72] hover:underline flex items-center gap-1">
            <span>View all</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#E2E8E4]/60">
          {(!dashData?.recentlyAddedBooks || dashData.recentlyAddedBooks.length === 0) ? (
            <p className="text-xs text-slate-400 py-6 text-center">No books in catalog yet.</p>
          ) : (
            dashData.recentlyAddedBooks.map((b) => (
              <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-13 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                    {b.coverImage ? (
                      <img src={b.coverImage} alt={b.title} className="w-full h-full object-cover" />
                    ) : (
                      <BookOpen className="w-4 h-4 m-auto text-slate-400 mt-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#172B24] line-clamp-1">{b.title}</p>
                    <p className="text-[11px] text-slate-500">{b.author} • {b.categoryName}</p>
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {b.bookId}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  {b.isReadable ? 'Readable' : 'Catalog'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </PageTransition>
  );
};
