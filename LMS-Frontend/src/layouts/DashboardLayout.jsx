import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = () => {
  const { user, logout, isAdmin, isAdminOrLibrarian, isMember } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-wrapper">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <NavLink to="/" style={{ color: 'white', textDecoration: 'none' }}>
            LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
          </NavLink>
        </div>

        <ul className="sidebar-menu">
          <li>
            <NavLink to="/dashboard" end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <i className="fa fa-tachometer"></i> Dashboard
            </NavLink>
          </li>

          <li>
            <NavLink to="/dashboard/books" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <i className="fa fa-book"></i> {isAdminOrLibrarian ? 'Book Management' : 'Browse Books'}
            </NavLink>
          </li>

          {isAdminOrLibrarian && (
            <>
              <li>
                <NavLink to="/dashboard/categories" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-tags"></i> Categories
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/members" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-id-card"></i> Members
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/issues" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-share-square"></i> Issue Books
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/returns" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-check-square"></i> Return Books
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/fines" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-money"></i> Fine Management
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-bar-chart"></i> Reports
                </NavLink>
              </li>
            </>
          )}

          {isMember && (
            <>
              <li>
                <NavLink to="/dashboard/my-issues" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-list-alt"></i> My Issued Books
                </NavLink>
              </li>
              <li>
                <NavLink to="/dashboard/my-fines" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <i className="fa fa-credit-card"></i> My Fines
                </NavLink>
              </li>
            </>
          )}

          {isAdmin && (
            <li>
              <NavLink to="/dashboard/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <i className="fa fa-users"></i> User Management
              </NavLink>
            </li>
          )}

          <li>
            <NavLink to="/dashboard/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <i className="fa fa-user-circle"></i> Profile & Password
            </NavLink>
          </li>

          <li style={{ marginTop: 'auto', borderTop: '1px solid #334155' }}>
            <NavLink to="/home" className="sidebar-link">
              <i className="fa fa-globe"></i> Public Website
            </NavLink>
          </li>
          <li>
            <button
              onClick={handleLogout}
              className="sidebar-link"
              style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}
            >
              <i className="fa fa-sign-out"></i> Logout
            </button>
          </li>
        </ul>
      </aside>

      {/* Main Content Area */}
      <div className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <h2 style={{ fontSize: '20px', color: '#1e293b' }}>
              Library Management System
            </h2>
            <span className={`badge ${user?.role === 'admin' ? 'badge-danger' : user?.role === 'librarian' ? 'badge-info' : 'badge-success'}`}>
              {user?.role?.toUpperCase()}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.name}</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>{user?.email}</div>
            </div>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: '#2c7ad6',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '16px'
              }}
            >
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Dynamic Nested Content */}
        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
