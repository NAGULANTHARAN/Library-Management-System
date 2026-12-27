import React, { useState, useEffect } from 'react';
import api from '../services/api';

const ReportsPage = () => {
  const [reportType, setReportType] = useState('issues');
  const [timeframe, setTimeframe] = useState('monthly');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports', {
        params: { type: reportType, timeframe }
      });
      setReportData(res.data.data || []);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [reportType, timeframe]);

  const handleExportCSV = () => {
    const token = localStorage.getItem('lms_token');
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    window.open(`${apiBase}/reports/export/csv?type=${reportType}`, '_blank');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>Circulation & Library Reports</h1>
          <p style={{ color: '#64748b' }}>Generate audit reports, tracking summaries, and export data in CSV format.</p>
        </div>
        <button onClick={handleExportCSV} className="btn-primary" style={{ background: '#059669' }}>
          <i className="fa fa-download"></i> Export CSV Report
        </button>
      </div>

      {/* Control Tabs */}
      <div style={{ background: 'white', padding: '18px', borderRadius: '8px', marginBottom: '20px', display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '5px' }}>
            REPORT CATEGORY
          </label>
          <select
            className="form-control"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            style={{ width: '220px' }}
          >
            <option value="issues">Book Issue Logs</option>
            <option value="returns">Book Return Logs</option>
            <option value="overdue">Overdue Delinquency Report</option>
            <option value="fines">Fine Collections Report</option>
            <option value="members">Member Activity Roster</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#64748b', marginBottom: '5px' }}>
            TIMEFRAME
          </label>
          <select
            className="form-control"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            style={{ width: '180px' }}
          >
            <option value="daily">Today (Daily)</option>
            <option value="weekly">Past 7 Days</option>
            <option value="monthly">Past 30 Days (Monthly)</option>
            <option value="all">All-Time Records</option>
          </select>
        </div>

        <button onClick={fetchReports} className="btn-secondary" style={{ marginTop: '22px' }}>
          <i className="fa fa-refresh"></i> Refresh
        </button>
      </div>

      {/* Data Table */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <i className="fa fa-spinner fa-spin" style={{ color: '#2c7ad6', fontSize: '28px' }}></i>
            <p style={{ marginTop: '10px' }}>Compiling report data...</p>
          </div>
        ) : reportData.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
            No records matched the selected report filters.
          </p>
        ) : (
          <table className="custom-table">
            <thead>
              {reportType === 'issues' && (
                <tr>
                  <th>Book Title</th>
                  <th>ISBN</th>
                  <th>Member</th>
                  <th>Member ID</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              )}
              {reportType === 'returns' && (
                <tr>
                  <th>Book Title</th>
                  <th>Member</th>
                  <th>Return Date</th>
                  <th>Overdue Days</th>
                  <th>Fine Incurred</th>
                  <th>Received By</th>
                </tr>
              )}
              {reportType === 'overdue' && (
                <tr>
                  <th>Book Title</th>
                  <th>Member</th>
                  <th>Phone</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              )}
              {reportType === 'fines' && (
                <tr>
                  <th>Member</th>
                  <th>Book</th>
                  <th>Fine Amount</th>
                  <th>Days Overdue</th>
                  <th>Status</th>
                </tr>
              )}
              {reportType === 'members' && (
                <tr>
                  <th>Member ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Joined Date</th>
                </tr>
              )}
            </thead>
            <tbody>
              {reportData.map((item, idx) => (
                <tr key={idx}>
                  {reportType === 'issues' && (
                    <>
                      <td style={{ fontWeight: '600' }}>{item.book?.title}</td>
                      <td>{item.book?.isbn}</td>
                      <td>{item.member?.name}</td>
                      <td>{item.member?.memberId}</td>
                      <td>{new Date(item.issueDate).toLocaleDateString()}</td>
                      <td>{new Date(item.dueDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${item.status === 'overdue' ? 'badge-danger' : 'badge-success'}`}>
                          {item.status.toUpperCase()}
                        </span>
                      </td>
                    </>
                  )}
                  {reportType === 'returns' && (
                    <>
                      <td style={{ fontWeight: '600' }}>{item.book?.title}</td>
                      <td>{item.member?.name}</td>
                      <td>{new Date(item.returnDate).toLocaleDateString()}</td>
                      <td>{item.overdueDays} days</td>
                      <td>${item.fineAmount}</td>
                      <td>{item.receivedBy?.name || 'Staff'}</td>
                    </>
                  )}
                  {reportType === 'overdue' && (
                    <>
                      <td style={{ fontWeight: '600' }}>{item.book?.title}</td>
                      <td>{item.member?.name}</td>
                      <td>{item.member?.phone}</td>
                      <td style={{ color: '#ef4444', fontWeight: 'bold' }}>{new Date(item.dueDate).toLocaleDateString()}</td>
                      <td><span className="badge badge-danger">OVERDUE</span></td>
                    </>
                  )}
                  {reportType === 'fines' && (
                    <>
                      <td style={{ fontWeight: '600' }}>{item.member?.name}</td>
                      <td>{item.issue?.book?.title || 'Loan'}</td>
                      <td>${item.amount}</td>
                      <td>{item.overdueDays}</td>
                      <td>
                        <span className={`badge ${item.status === 'paid' ? 'badge-success' : 'badge-danger'}`}>
                          {item.status.toUpperCase()}
                        </span>
                      </td>
                    </>
                  )}
                  {reportType === 'members' && (
                    <>
                      <td style={{ color: '#2c7ad6', fontWeight: 'bold' }}>{item.memberId}</td>
                      <td style={{ fontWeight: '600' }}>{item.name}</td>
                      <td>{item.email}</td>
                      <td>{item.phone}</td>
                      <td><span className="badge badge-success">{item.status.toUpperCase()}</span></td>
                      <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
