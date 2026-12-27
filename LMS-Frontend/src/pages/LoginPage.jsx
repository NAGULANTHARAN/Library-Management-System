import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both email/username and password');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="slider" style={{ background: "url('/img/1.jpeg') no-repeat center center", backgroundSize: 'cover' }}>
      <div id="x">
        WELCOME TO LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
        <p style={{ fontSize: '15px', marginTop: '10px', color: '#e2e8f0' }}>
          ACCESS YOUR PATRON ACCOUNT & BORROWED BOOKS
        </p>
      </div>

      <div id="y">
        <div id="l" style={{ margin: 'auto' }}>
          <h1 style={{ textAlign: 'center', color: '#2c7ad6', marginBottom: '20px' }}>
            USER LOGIN
          </h1>

          {error && (
            <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '14px' }}>
              {error}
            </div>
          )}

          <form id="student" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="USER NAME OR EMAIL"
              className="t"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="PASSWORD"
              className="t"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="btn-login"
              style={{ marginBottom: '15px' }}
            >
              {loading ? 'SIGNING IN...' : 'LOGIN'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <Link to="/forgot-password" style={{ color: 'blue', textDecoration: 'none' }}>
                Forgot Password?
              </Link>
              <Link to="/register" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 'bold' }}>
                Don't have an account? Register
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
