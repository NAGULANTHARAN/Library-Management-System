import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Save, ShieldCheck } from 'lucide-react';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import { ChangePasswordSection } from '../../components/common/ChangePasswordSection';
import toast from 'react-hot-toast';

export const SettingsPage = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    libraryName: 'Readsify Digital Library',
    borrowingPeriodDays: 14,
    maxActiveBooksPerUser: 5,
    overdueFinePerDay: 5,
    reservationExpiryDays: 3,
    contactEmail: 'support@readsify.lib',
    contactPhone: '+1 (800) 555-0199'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/settings');
        if (res.data.success && res.data.data) {
          setSettings(res.data.data);
        }
      } catch {}
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/settings', settings);
      if (res.data.success) {
        toast.success('Library settings updated successfully!');
      }
    } catch {
      toast.error('Failed to update settings');
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Configuration"
        title="Library Settings & Admin Security"
        subtitle="Manage Readsify library configuration and administrator password security."
      />

      <form onSubmit={handleSubmit} className="surface-card p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
              Library Display Name
            </label>
            <input
              type="text"
              required
              value={settings.libraryName}
              onChange={(e) => setSettings({ ...settings, libraryName: e.target.value })}
              className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
              Contact Support Email
            </label>
            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
              className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172B24] uppercase tracking-wider mb-1.5">
              Contact Phone
            </label>
            <input
              type="text"
              value={settings.contactPhone || ''}
              onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
              className="w-full px-4 py-2.5 bg-[#F7F8F4] border border-[#E2E8E4] rounded-2xl text-xs text-[#172B24] outline-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4EAE6] flex justify-end">
          <button type="submit" className="btn-primary px-6 py-3">
            <Save className="w-4 h-4 text-[#E5A93B]" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>

      {/* Admin Role Password Change & Security Section */}
      <div className="surface-card p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E4EAE6]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#143D30] text-[#E5A93B] flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold font-editorial text-[#13261F]">
                Administrator Account & Password Security
              </h2>
              <p className="text-xs text-[#5E6E68]">
                {user?.fullName || user?.name || 'Library Admin'} · {user?.email}
              </p>
            </div>
          </div>
          <span className="text-[11px] uppercase font-bold tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-[#143D30] border border-emerald-200">
            Role: {user?.role || 'admin'}
          </span>
        </div>

        <ChangePasswordSection heading="Change Admin Password" />
      </div>
    </PageTransition>
  );
};
