import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mail, ArrowRight, ArrowLeft } from 'lucide-react';
import { ReadsifyLogo } from '../../components/common/BrandLogo';
import { PageTransition } from '../../components/common/MotionPrimitives';
import api from '../../services/api';
import toast from 'react-hot-toast';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.success) {
        toast.success(res.data.message);
        setResetToken(res.data.resetToken);
        setStep(2);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: resetToken,
        newPassword
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setStep(3);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="min-h-screen flex items-center justify-center p-6 bg-[#F7F8F2]">
      <div className="w-full max-w-md bg-white p-8 md:p-10 rounded-3xl shadow-elevated border border-[#E4EAE6]">
        <div className="mb-6">
          <Link to="/" className="inline-block" aria-label="Back to Readsify home">
            <ReadsifyLogo subtitle="Digital Library" />
          </Link>
        </div>

        {step === 1 && (
          <div>
            <h2 className="text-2xl font-bold text-[#172B24] font-editorial mb-2">Reset Password</h2>
            <p className="text-xs text-slate-500 mb-6">Enter your registered email address to receive password reset instructions.</p>
            <form onSubmit={handleRequestToken} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#174C3C] text-white rounded-2xl text-xs font-bold shadow-md hover:bg-[#0F3328] transition-all flex items-center justify-center gap-2"
              >
                {loading ? 'Generating Token...' : 'Send Reset Instructions'}
              </button>
            </form>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-2xl font-bold text-[#172B24] font-editorial mb-2">Set New Password</h2>
            <p className="text-xs text-slate-500 mb-6">Enter your new password below. Token was auto-applied for development convenience.</p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-2">Reset Token</label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs font-mono text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-2">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-4 py-3 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] focus:ring-2 focus:ring-[#2D8C72] outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#174C3C] text-white rounded-2xl text-xs font-bold shadow-md hover:bg-[#0F3328] transition-all"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        )}

        {step === 3 && (
          <div className="text-center py-6">
            <h3 className="text-xl font-bold text-emerald-800 font-editorial mb-2">Password Reset Successful</h3>
            <p className="text-xs text-slate-600 mb-6">Your account password has been updated. You can now login with your new credentials.</p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#174C3C] text-white rounded-2xl text-xs font-bold"
            >
              Back to Login <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[#E2E8E4] text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#174C3C]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
          </Link>
        </div>
      </div>
    </PageTransition>
  );
};
