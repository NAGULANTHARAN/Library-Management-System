import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { FileBarChart2, Download } from 'lucide-react';
import { PageTransition, PageHeader, EmptyState } from '../../components/common/MotionPrimitives';
import toast from 'react-hot-toast';

export const ReportsPage = () => {
  const [reportType, setReportType] = useState('inventory');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports', {
        params: {
          type: reportType,
          startDate: startDate || undefined,
          endDate: endDate || undefined
        }
      });
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType]);

  const exportCSV = () => {
    if (reportData.length === 0) {
      toast.error('No records available to export');
      return;
    }

    const headers = Object.keys(reportData[0]).filter(k => typeof reportData[0][k] !== 'object');
    const csvRows = [headers.join(',')];

    for (const row of reportData) {
      const values = headers.map(header => {
        const val = row[header];
        return `"${val ? String(val).replace(/"/g, '""') : ''}"`;
      });
      csvRows.push(values.join(','));
    }

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Readsify_${reportType}_report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success('Report CSV exported!');
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Audit & Analytics"
        title="Reports & Exports"
        subtitle="Filter library records and generate official CSV report exports."
        actions={
          <button
            onClick={exportCSV}
            disabled={reportData.length === 0}
            className="btn-primary"
          >
            <Download className="w-4 h-4 text-[#E5A93B]" />
            <span>Export CSV</span>
          </button>
        }
      />

      {/* Filter Selector */}
      <div className="bg-white p-5 rounded-3xl border border-[#E2E8E4] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'inventory', label: 'Book Inventory' },
            { id: 'members', label: 'Member Roster' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setReportType(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportType === tab.id
                  ? 'bg-[#174C3C] text-white shadow-sm'
                  : 'bg-[#F7F8F4] text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs text-slate-700 outline-none"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-xl text-xs text-slate-700 outline-none"
          />
          <button
            onClick={fetchReport}
            className="px-3 py-1.5 bg-[#2D8C72] text-white rounded-xl text-xs font-bold hover:bg-[#174C3C]"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Report Records Table */}
      <div className="bg-white rounded-3xl border border-[#E2E8E4] overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Generating report...</div>
        ) : reportData.length === 0 ? (
          <div className="p-12 text-center">
            <FileBarChart2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-sm text-[#172B24]">No Report Records Found</h3>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-[#F7F8F4] border-b border-[#E2E8E4] uppercase font-bold text-[#172B24] text-[10px] tracking-wider sticky top-0">
                <tr>
                  {Object.keys(reportData[0])
                    .filter(k => !['_id', '__v'].includes(k))
                    .map((header, idx) => (
                      <th key={idx} className="py-3 px-4 whitespace-nowrap">{header}</th>
                    ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E4]/60">
                {reportData.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[#F7F8F4]/50">
                    {Object.keys(reportData[0])
                      .filter(k => !['_id', '__v'].includes(k))
                      .map((k, cIdx) => (
                        <td key={cIdx} className="py-2.5 px-4 whitespace-nowrap">
                          {typeof row[k] === 'object' && row[k] !== null
                            ? row[k].title || row[k].name || JSON.stringify(row[k])
                            : String(row[k] ?? '—')}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageTransition>
  );
};
