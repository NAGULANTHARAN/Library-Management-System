import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { PageTransition, PageHeader } from '../../components/common/MotionPrimitives';
import { ChangePasswordSection } from '../../components/common/ChangePasswordSection';

export const ProfilePage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <PageTransition className="space-y-6 max-w-2xl">
      <PageHeader
        eyebrow="Account Profile"
        title={isAdmin ? 'Administrator Profile & Security' : 'My Profile & Security'}
        subtitle={
          isAdmin
            ? 'Manage your administrator identity and password security.'
            : 'Manage your patron identification and password security.'
        }
      />

      <div className="bg-white p-8 rounded-3xl border border-[#E2E8E4] shadow-sm space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-[#E2E8E4]">
          <div className="w-16 h-16 rounded-full bg-[#174C3C] text-white flex items-center justify-center font-bold text-2xl font-editorial shadow-md">
            {(user?.fullName || user?.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#172B24]">{user?.fullName || user?.name}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-[11px] font-mono bg-emerald-50 text-[#174C3C] font-bold px-2 py-0.5 rounded-md border border-[#E2E8E4]">
                {user?.memberId || 'Active'}
              </span>
              <span className="text-[11px] uppercase font-bold text-[#2D8C72] bg-[#F7F8F4] px-2 py-0.5 rounded-md">
                Role: {user?.role}
              </span>
            </div>
          </div>
        </div>

        <ChangePasswordSection heading="Change Password" />
      </div>
    </PageTransition>
  );
};
