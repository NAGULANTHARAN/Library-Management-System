import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, LogOut, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export const ProfileDropdown = () => {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isOpen]);

  const displayName = user?.fullName || user?.name || 'Member';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2 p-1 pr-2 rounded-full hover:bg-[#F7F8F2] transition-colors text-left border border-transparent hover:border-[#E4EAE6]"
      >
        <div className="w-8 h-8 rounded-full bg-[#143D30] text-white flex items-center justify-center font-bold text-xs shadow-sm">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div className="hidden md:block leading-tight">
          <p className="text-xs font-bold text-[#13261F] truncate max-w-[120px]">{displayName}</p>
          <span className="text-[10px] uppercase font-semibold text-[#257A63] tracking-wider">
            {user?.role || 'user'}
          </span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-[#5E6E68]" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2.5 w-56 bg-white rounded-2xl shadow-elevated border border-[#E4EAE6] py-2 z-50"
          >
            <div className="px-4 py-2.5 border-b border-[#E4EAE6]">
              <p className="text-xs font-bold text-[#13261F] truncate">{displayName}</p>
              <p className="text-[11px] text-[#5E6E68] truncate">{user?.email}</p>
              {user?.memberId && (
                <span className="mt-1.5 inline-block text-[10px] font-mono bg-[#F7F8F2] text-[#143D30] font-semibold px-2 py-0.5 rounded-md border border-[#E4EAE6]">
                  {user.memberId}
                </span>
              )}
            </div>

            <div className="py-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate(user?.role === 'admin' ? '/admin/settings' : '/user/profile');
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-[#13261F] hover:bg-[#F7F8F2] flex items-center gap-2.5"
              >
                <User className="w-4 h-4 text-[#5E6E68]" />
                <span>{user?.role === 'admin' ? 'Settings & Password' : 'My Profile & Security'}</span>
              </button>
            </div>

            <div className="pt-1 border-t border-[#E4EAE6]">
              <button
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2.5 font-semibold"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
