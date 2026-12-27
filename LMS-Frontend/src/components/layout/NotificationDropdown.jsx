import React, { useState, useEffect, useRef } from 'react';
import { Bell, Clock, CheckCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 45000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isOpen]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {}
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Notifications"
        className="relative p-2 text-[#5E6E68] hover:text-[#143D30] hover:bg-[#F7F8F2] rounded-full transition-colors focus:outline-none"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white rounded-2xl shadow-elevated border border-[#E4EAE6] py-3 z-50"
          >
            <div className="flex items-center justify-between px-4 pb-2.5 border-b border-[#E4EAE6]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-[#13261F]">Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-[11px] bg-emerald-50 text-[#143D30] px-2 py-0.5 rounded-full font-semibold border border-emerald-200">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs text-[#257A63] hover:text-[#143D30] font-semibold inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#E4EAE6]/60">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#5E6E68]">
                  You're all caught up.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    onClick={() => !n.isRead && handleMarkAsRead(n._id)}
                    className={`p-3.5 hover:bg-[#F7F8F2] transition-colors cursor-pointer flex gap-3 ${
                      !n.isRead ? 'bg-emerald-50/40' : ''
                    }`}
                  >
                    <div
                      className="w-2 h-2 mt-1.5 rounded-full flex-shrink-0 bg-[#257A63]"
                      style={{ opacity: n.isRead ? 0 : 1 }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#13261F]">{n.title}</p>
                      <p className="text-xs text-[#5E6E68] mt-0.5 leading-relaxed">{n.message}</p>
                      <div className="flex items-center gap-1 text-[10px] text-[#8A9892] mt-1.5">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
