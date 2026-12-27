import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: '18px' }}>
        <i className="fa fa-spinner fa-spin" style={{ marginRight: '10px', fontSize: '28px', color: '#2c7ad6' }}></i> Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
        <p>You do not have permission to view this page with your current role ({user.role}).</p>
        <a href="/dashboard" className="btn-primary" style={{ marginTop: '20px', display: 'inline-block' }}>
          Go to Dashboard
        </a>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
