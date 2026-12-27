import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const IndexPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Student Login State
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentError, setStudentError] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);

  // Admin Login State
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setStudentError('');
    if (!studentEmail || !studentPassword) {
      setStudentError('Please fill in both fields');
      return;
    }
    setStudentLoading(true);
    try {
      await login(studentEmail, studentPassword);
      navigate('/dashboard');
    } catch (err) {
      setStudentError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setStudentLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!adminEmail || !adminPassword) {
      setAdminError('Please fill in both fields');
      return;
    }
    setAdminLoading(true);
    try {
      await login(adminEmail, adminPassword);
      navigate('/dashboard');
    } catch (err) {
      setAdminError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div id="slider">
      {/* Left Welcome Branding */}
      <div id="x">
        WELCOME TO LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
        <p style={{ fontSize: '15px', marginTop: '10px', color: '#e2e8f0' }}>
          YOUR MODERN AUTOMATED LIBRARY MANAGEMENT SYSTEM
        </p>
      </div>

      {/* Center Student Login Form */}
      <div id="y">
        <div id="l">
          <h1 style={{ textAlign: 'center', color: '#2c7ad6', marginBottom: '15px' }}>STUDENT</h1>
          {studentError && (
            <div style={{ color: '#ef4444', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '10px', fontSize: '13px' }}>
              {studentError}
            </div>
          )}
          <form id="student" onSubmit={handleStudentLogin}>
            <input
              type="text"
              placeholder="EMAIL OR USERNAME"
              className="t"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
            />
            <input
              type="password"
              placeholder="PASSWORD"
              className="t"
              value={studentPassword}
              onChange={(e) => setStudentPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={studentLoading}
              style={{
                border: 'none',
                width: '100%',
                height: '35px',
                backgroundColor: '#2c7ad6',
                color: 'white',
                fontWeight: 'bold',
                cursor: 'pointer',
                borderRadius: '4px',
                marginBottom: '10px'
              }}
            >
              {studentLoading ? 'LOGGING IN...' : 'LOGIN'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '8px' }}>
              <Link to="/forgot-password" style={{ color: 'blue', textDecoration: 'none' }}>
                Forgot Password?
              </Link>
              <Link to="/register" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 'bold' }}>
                New Student? Register
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Right Admin Login Form */}
      <div id="z">
        <div id="r">
          <h1 style={{ textAlign: 'center', color: 'white', marginBottom: '15px' }}>ADMIN</h1>
          {adminError && (
            <div style={{ color: '#991b1b', background: '#fee2e2', padding: '8px', borderRadius: '4px', marginBottom: '10px', fontSize: '13px' }}>
              {adminError}
            </div>
          )}
          <form id="Teacher" onSubmit={handleAdminLogin}>
            <input
              type="text"
              placeholder="ADMIN EMAIL"
              className="t"
              style={{ borderColor: '#ffffff', color: '#000' }}
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
            />
            <input
              type="password"
              placeholder="PASSWORD"
              className="t"
              style={{ borderColor: '#ffffff', color: '#000' }}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={adminLoading}
              style={{
                border: 'none',
                width: '100%',
                height: '35px',
                backgroundColor: 'white',
                color: '#2c7ad6',
                fontWeight: 'bold',
                cursor: 'pointer',
                borderRadius: '4px',
                marginBottom: '10px'
              }}
            >
              {adminLoading ? 'AUTHENTICATING...' : 'LOGIN'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '8px' }}>
              <Link to="/forgot-password" style={{ color: 'white', textDecoration: 'none' }}>
                Forgot Password?
              </Link>
              <span style={{ color: '#e2e8f0', fontSize: '12px' }}>Role: Admin / Librarian</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default IndexPage;
