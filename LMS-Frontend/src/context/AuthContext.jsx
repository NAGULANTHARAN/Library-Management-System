import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('lms_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('lms_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success && res.data.user) {
            setUser(res.data.user);
            localStorage.setItem('lms_user', JSON.stringify(res.data.user));
            const latestToken = localStorage.getItem('lms_token');
            if (latestToken && latestToken !== token) {
              setToken(latestToken);
            }
          }
        } catch {
          setToken(null);
          setUser(null);
          localStorage.removeItem('lms_token');
          localStorage.removeItem('lms_refresh_token');
          localStorage.removeItem('lms_user');
        }
      }
      setLoading(false);
    };

    verifySession();
  }, [token]);

  const login = async (email, password) => {
    try {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const res = await api.post('/auth/login', {
        email: normalizedEmail,
        password
      });

      if (res.data.success) {
        const { token: receivedToken, refreshToken, user: receivedUser } = res.data;
        localStorage.setItem('lms_token', receivedToken);
        if (refreshToken) {
          localStorage.setItem('lms_refresh_token', refreshToken);
        }
        localStorage.setItem('lms_user', JSON.stringify(receivedUser));
        setToken(receivedToken);
        setUser(receivedUser);
        toast.success(`Welcome back, ${receivedUser.fullName || receivedUser.name}!`);
        return receivedUser;
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid email or password';
      toast.error(message);
      throw new Error(message);
    }
  };

  const register = async ({ fullName, email, password, confirmPassword }) => {
    try {
      const cleanName = String(fullName || '').trim();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const res = await api.post('/auth/register', {
        fullName: cleanName,
        name: cleanName,
        email: normalizedEmail,
        password,
        confirmPassword
      });

      if (res.data.success) {
        toast.success(res.data.message || 'Account created successfully! Please sign in.');
        return res.data;
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed';
      toast.error(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_refresh_token');
      localStorage.removeItem('lms_user');
      toast.success('Logged out successfully');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
