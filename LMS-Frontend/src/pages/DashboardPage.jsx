import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const DashboardPage = () => {
  const { user, isAdminOrLibrarian, isMember } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px 0', fontSize: '18px' }}>
        <i className="fa fa-spinner fa-spin" style={{ color: '#2c7ad6', fontSize: '32px' }}></i>
        <p style={{ marginTop: '10px' }}>Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '15px', borderRadius: '6px' }}>
        <p><strong>Error:</strong> {error}</p>
        <button onClick={fetchDashboard} className="btn-primary" style={{ marginTop: '10px' }}>
          Retry
        </button>
      </div>
    );
  }

  // Member Dashboard View
  if (isMember) {
    const stats = data?.stats || {};
    const myIssues = data?.myActiveIssues || [];
    const recentReturns = data?.recentReturns || [];

    return (
      <div>
        <div style={{ marginBottom: '25px' }}>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>
            Welcome, {user?.name}! 👋
          </h1>
          <p style={{ color: '#64748b' }}>Here is your library borrowing activity and status overview.</p>
        </div>

        {/* Member Stats */}
        <div className="stats-grid">
          <div className="stat-card" style={{ borderLeftColor: '#2c7ad6' }}>
            <div className="stat-icon"><i className="fa fa-book"></i></div>
            <div className="stat-info">
              <h4>Active Borrowed Books</h4>
              <div className="stat-value">{stats.myIssuedCount || 0}</div>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeftColor: stats.myPendingFine > 0 ? '#ef4444' : '#10b981' }}>
            <div className="stat-icon"><i className="fa fa-money"></i></div>
            <div className="stat-info">
              <h4>Pending Fine Amount</h4>
              <div className="stat-value">${stats.myPendingFine || 0}</div>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeftColor: '#8b5cf6' }}>
            <div className="stat-icon"><i className="fa fa-search"></i></div>
            <div className="stat-info">
              <h4>Available in Catalog</h4>
              <div className="stat-value">{stats.availableCatalogBooks || 0}</div>
            </div>
          </div>
        </div>

        {/* Current Borrowed Books Table */}
        <div className="table-container" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ fontSize: '18px', color: '#1e293b' }}>My Currently Issued Books</h3>
            <Link to="/dashboard/books" className="btn-primary" style={{ fontSize: '13px' }}>
              <i className="fa fa-search"></i> Browse Catalog
            </Link>
          </div>

          {myIssues.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>
              You do not have any borrowed books at the moment.
            </p>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Book Title</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myIssues.map((issue) => {
                  const isOverdue = new Date(issue.dueDate) < new Date();
                  return (
                    <tr key={issue._id}>
                      <td style={{ fontWeight: '600' }}>{issue.book?.title}</td>
                      <td>{new Date(issue.issueDate).toLocaleDateString()}</td>
                      <td>{new Date(issue.dueDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${isOverdue ? 'badge-danger' : 'badge-success'}`}>
                          {isOverdue ? 'OVERDUE' : 'BORROWED'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // Admin / Librarian View
  const stats = data?.stats || {};
  const recentIssues = data?.recentIssues || [];
  const recentReturns = data?.recentReturns || [];
  const categories = data?.categoryDistribution || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h1 style={{ fontSize: '24px', color: '#1e293b' }}>
            System Dashboard Overview
          </h1>
          <p style={{ color: '#64748b' }}>Live metrics, books circulation, and library operations.</p>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/dashboard/issues" className="btn-primary">
            <i className="fa fa-plus-circle"></i> Issue Book
          </Link>
          <Link to="/dashboard/returns" className="btn-secondary" style={{ background: '#10b981' }}>
            <i className="fa fa-check-circle"></i> Return Book
          </Link>
          <Link to="/dashboard/books" className="btn-secondary">
            <i className="fa fa-book"></i> Add Book
          </Link>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="stats-grid">
        <div className="stat-card" style={{ borderLeftColor: '#2c7ad6' }}>
          <div className="stat-icon"><i className="fa fa-book"></i></div>
          <div className="stat-info">
            <h4>Total Titles</h4>
            <div className="stat-value">{stats.totalBooks || 0}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#0ea5e9' }}>
          <div className="stat-icon"><i className="fa fa-check-square-o"></i></div>
          <div className="stat-info">
            <h4>Available Copies</h4>
            <div className="stat-value">{stats.availableBooks || 0}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#f59e0b' }}>
          <div className="stat-icon"><i className="fa fa-share-square-o"></i></div>
          <div className="stat-info">
            <h4>Issued Books</h4>
            <div className="stat-value">{stats.issuedBooks || 0}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#ef4444' }}>
          <div className="stat-icon"><i className="fa fa-exclamation-triangle"></i></div>
          <div className="stat-info">
            <h4>Overdue Books</h4>
            <div className="stat-value">{stats.overdueBooks || 0}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#10b981' }}>
          <div className="stat-icon"><i className="fa fa-users"></i></div>
          <div className="stat-info">
            <h4>Registered Members</h4>
            <div className="stat-value">{stats.totalMembers || 0}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeftColor: '#8b5cf6' }}>
          <div className="stat-icon"><i className="fa fa-dollar"></i></div>
          <div className="stat-info">
            <h4>Pending Fines</h4>
            <div className="stat-value">${stats.pendingFineAmount || 0}</div>
          </div>
        </div>
      </div>

      {/* Two Column Section: Recent Issues & Returns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px' }}>
        {/* Recent Issues */}
        <div className="table-container" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ fontSize: '17px', color: '#1e293b' }}>Recent Book Issues</h3>
            <Link to="/dashboard/issues" style={{ fontSize: '13px', color: '#2c7ad6', textDecoration: 'none' }}>
              View All →
            </Link>
          </div>
          {recentIssues.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center' }}>No recent issues recorded.</p>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Member</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentIssues.map((issue) => (
                  <tr key={issue._id}>
                    <td style={{ fontWeight: '500' }}>{issue.book?.title}</td>
                    <td>{issue.member?.name} ({issue.member?.memberId})</td>
                    <td>{new Date(issue.dueDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${issue.status === 'overdue' ? 'badge-danger' : 'badge-success'}`}>
                        {issue.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent Returns */}
        <div className="table-container" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ fontSize: '17px', color: '#1e293b' }}>Recent Returns</h3>
            <Link to="/dashboard/returns" style={{ fontSize: '13px', color: '#2c7ad6', textDecoration: 'none' }}>
              View All →
            </Link>
          </div>
          {recentReturns.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center' }}>No return transactions recorded.</p>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Member</th>
                  <th>Return Date</th>
                  <th>Fine</th>
                </tr>
              </thead>
              <tbody>
                {recentReturns.map((ret) => (
                  <tr key={ret._id}>
                    <td style={{ fontWeight: '500' }}>{ret.book?.title}</td>
                    <td>{ret.member?.name}</td>
                    <td>{new Date(ret.returnDate).toLocaleDateString()}</td>
                    <td>
                      {ret.fineAmount > 0 ? (
                        <span className="badge badge-warning">${ret.fineAmount}</span>
                      ) : (
                        <span className="badge badge-success">$0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Category Overview */}
      <div className="table-container" style={{ padding: '20px', marginTop: '25px' }}>
        <h3 style={{ fontSize: '17px', color: '#1e293b', marginBottom: '15px' }}>
          Category Distribution
        </h3>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          {categories.map((c, i) => (
            <div
              key={i}
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                padding: '12px 20px',
                minWidth: '160px'
              }}
            >
              <div style={{ fontSize: '13px', color: '#64748b' }}>{c.name}</div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e293b', marginTop: '4px' }}>
                {c.bookCount} <span style={{ fontSize: '12px', fontWeight: 'normal', color: '#94a3b8' }}>books</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
