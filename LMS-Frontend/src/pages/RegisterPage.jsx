import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role: 'member'
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="slider" style={{ background: "url('/img/1.jpeg') no-repeat center center", backgroundSize: 'cover' }}>
      <div id="x">
        WELCOME TO LIBRARY<b style={{ color: '#2c7ad6' }}>ZONE</b>
        <p style={{ fontSize: '15px', marginTop: '10px', color: '#e2e8f0' }}>
          JOIN AS A REGISTERED LIBRARY MEMBER
        </p>
      </div>

      <div id="y">
        <div id="l" style={{ margin: 'auto', minHeight: '480px' }}>
          <h1 style={{ textAlign: 'center', color: '#2c7ad6', marginBottom: '15px' }}>
            REGISTER
          </h1>

          {error && (
            <div style={{ color: '#b91c1c', background: '#fee2e2', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '14px' }}>
              {error}
            </div>
          )}

          <form id="student" onSubmit={handleSubmit}>
            <input
              type="text"
              name="name"
              placeholder="FULL NAME"
              className="t"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <input
              type="email"
              name="email"
              placeholder="EMAIL ADDRESS"
              className="t"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <input
              type="text"
              name="phone"
              placeholder="PHONE NUMBER"
              className="t"
              value={formData.phone}
              onChange={handleChange}
              required
            />
            <input
              type="password"
              name="password"
              placeholder="PASSWORD (MIN 6 CHARS)"
              className="t"
              value={formData.password}
              onChange={handleChange}
              required
            />
            <input
              type="password"
              name="confirmPassword"
              placeholder="CONFIRM PASSWORD"
              className="t"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="btn-login"
              style={{ marginBottom: '15px' }}
            >
              {loading ? 'REGISTERING...' : 'SAVE & REGISTER'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <Link to="/login" style={{ color: '#2c7ad6', textDecoration: 'none' }}>
                Already registered? Login
              </Link>
              <Link to="/forgot-password" style={{ color: 'blue', textDecoration: 'none' }}>
                Forgot Password?
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
