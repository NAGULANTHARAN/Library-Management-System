import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, Library } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ReadsifyLogo } from '../../components/common/BrandLogo';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter both email address and password.');
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const authenticatedUser = await login(cleanEmail, password);
      if (authenticatedUser.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/user/dashboard', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="min-h-screen flex flex-col md:flex-row bg-[#F7F8F2]">
      {/* Left Section - Logo & Welcome Showcase */}
      <div className="w-full md:w-1/2 bg-[#143D30] text-white p-8 md:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#E9B44C_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        <div className="relative z-10">
          <Link to="/" className="inline-block" aria-label="Back to Readsify home">
            <ReadsifyLogo subtitle="Digital Library" darkSurface size="lg" />
          </Link>
        </div>

        <div className="my-auto py-12 relative z-10 max-w-lg">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-800/80 text-emerald-200 text-xs font-semibold mb-6 border border-emerald-700">
            <Library className="w-3.5 h-3.5 text-[#E9B44C]" /> English Storytelling Repository
          </span>
          <h1 className="text-3xl md:text-5xl font-bold font-editorial text-white leading-tight mb-6">
            Welcome back to Readsify.
          </h1>
          <p className="text-emerald-100/90 text-sm md:text-base leading-relaxed">
            Discover, read online, borrow, and explore romantic, emotional, philosophical, and classic storytelling volumes in one place.
          </p>
        </div>

        <div className="relative z-10 text-xs text-emerald-300/80 flex items-center justify-between border-t border-emerald-800/60 pt-4">
          <span>&copy; {new Date().getFullYear()} Readsify. All rights reserved.</span>
          <span>Digital Library</span>
        </div>
      </div>

      {/* Right Section - Clean Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-16">
        <div className="w-full max-w-md bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-[#E2E8E4]">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[#172B24] font-editorial">Sign in to your account</h2>
            <p className="text-xs text-slate-500 mt-1">Enter your email address and password to continue.</p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2D8C72] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-3 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2D8C72] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end text-xs">
              <Link to="/forgot-password" className="text-[#2D8C72] hover:text-[#174C3C] font-semibold">
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-[#174C3C] hover:bg-[#0F3328] text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#E2E8E4] text-center">
            <p className="text-xs text-slate-600">
              Don't have an account?{' '}
              <Link to="/register" className="text-[#2D8C72] font-bold hover:underline">
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
