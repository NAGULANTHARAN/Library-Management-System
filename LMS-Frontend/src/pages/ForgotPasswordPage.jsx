import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1); // 1: request token, 2: reset password
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.resetToken) {
        setResetToken(res.data.resetToken);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/auth/reset-password', { resetToken, newPassword });
      setMessage(res.data.message);
      setStep(3); // success state
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="slider" style={{ background: "url('/img/1.jpeg') no-repeat center center", backgroundSize: 'cover' }}>
      <div id="x">
        WELCOME TO LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
        <p style={{ fontSize: '15px', marginTop: '10px', color: '#e2e8f0' }}>
          PASSWORD RECOVERY & SECURITY
        </p>
      </div>

      <div id="y">
        <div id="l" style={{ margin: 'auto' }}>
          <h1 style={{ textAlign: 'center', color: '#2c7ad6', marginBottom: '20px' }}>
            RESET PASSWORD
          </h1>

          {error && (
            <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '14px' }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{ color: '#15803d', background: '#dcfce7', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '14px' }}>
              {message}
            </div>
          )}

          {step === 1 && (
            <form id="student" onSubmit={handleRequestToken}>
              <p style={{ fontSize: '14px', marginBottom: '15px', color: '#475569' }}>
                Enter your registered email address to receive a secure password reset token:
              </p>
              <input
                type="email"
                placeholder="YOUR EMAIL ADDRESS"
                className="t"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-login"
                style={{ marginBottom: '15px' }}
              >
                {loading ? 'SENDING...' : 'REQUEST RESET TOKEN'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form id="student" onSubmit={handleResetPassword}>
              <p style={{ fontSize: '14px', marginBottom: '15px', color: '#475569' }}>
                Enter the reset token and choose your new strong password:
              </p>
              <input
                type="text"
                placeholder="RESET TOKEN"
                className="t"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="NEW PASSWORD"
                className="t"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-login"
                style={{ marginBottom: '15px' }}
              >
                {loading ? 'RESETTING...' : 'SET NEW PASSWORD'}
              </button>
            </form>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ fontSize: '16px', color: '#16a34a', fontWeight: 'bold', marginBottom: '20px' }}>
                Your password has been changed!
              </p>
              <Link to="/login" className="btn-primary" style={{ display: 'inline-block' }}>
                Go to Login
              </Link>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginTop: '15px' }}>
            <Link to="/login" style={{ color: 'blue', textDecoration: 'none' }}>
              Back to Login
            </Link>
            <Link to="/register" style={{ color: '#16a34a', textDecoration: 'none' }}>
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
