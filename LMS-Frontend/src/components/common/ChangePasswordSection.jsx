import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

/**
 * Shared password change form used across both Admin Settings and User Profile.
 */
export const ChangePasswordSection = ({ heading = 'Change Password', showTempBanner = true }) => {
  const { user, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        logout();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {showTempBanner && user?.mustChangePassword && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>Your account is using a temporary password. Please change your password below before production use.</span>
        </div>
      )}

      <form onSubmit={handleChangePassword} className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#172B24] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#2D8C72]" />
            <span>{heading}</span>
          </h3>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="text-xs text-[#2D8C72] font-semibold flex items-center gap-1"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide' : 'Show'}</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
            Current Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none focus:ring-2 focus:ring-[#2D8C72]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
              New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, upper, lower, number/symbol"
              className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
              Confirm New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none focus:ring-2 focus:ring-[#2D8C72]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#174C3C] text-white rounded-2xl text-xs font-bold hover:bg-[#0F3328] disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
