import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Compass,
  BookOpen,
  Globe,
  Tags,
  Heart,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationDropdown } from '../components/layout/NotificationDropdown';
import { ProfileDropdown } from '../components/layout/ProfileDropdown';
import { GlobalSearch } from '../components/layout/GlobalSearch';
import { ReadsifyLogo } from '../components/common/BrandLogo';

const NAV_GROUPS = [
  {
    heading: 'Discover',
    items: [
      { label: 'Home', path: '/user/dashboard', icon: Compass },
      { label: 'Explore Books', path: '/user/explore', icon: BookOpen },
      { label: 'Online Discovery', path: '/user/online-discovery', icon: Globe },
      { label: 'Categories', path: '/user/categories', icon: Tags }
    ]
  },
  {
    heading: 'My Shelf',
    items: [
      { label: 'Wishlist', path: '/user/wishlist', icon: Heart }
    ]
  },
  {
    heading: 'Account',
    items: [
      { label: 'Notifications', path: '/user/notifications', icon: Bell },
      { label: 'Profile & Security', path: '/user/profile', icon: User }
    ]
  }
];

export const UserLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();

  const renderNavLinks = (isCompact = false, closeDrawer = false) => (
    <div className="space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1">
          {!isCompact && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#8A9892] mb-1">
              {group.heading}
            </p>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeDrawer ? () => setMobileOpen(false) : undefined}
                title={isCompact ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold transition-all duration-150 ${
                    isCompact ? 'justify-center px-2' : ''
                  } ${
                    isActive
                      ? 'bg-[#143D30] text-white shadow-sm'
                      : 'text-[#5E6E68] hover:bg-[#F7F8F2] hover:text-[#13261F]'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8F2] text-[#13261F]">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#0D2B22]/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Compact Collapsible Desktop Sidebar + Mobile Drawer */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 bg-white border-r border-[#E4EAE6] flex flex-col justify-between transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[232px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Compact Brand Header */}
          <div className="h-16 flex items-center justify-between px-3.5 border-b border-[#E4EAE6] flex-shrink-0">
            <NavLink
              to="/user/dashboard"
              className={`flex items-center min-w-0 ${collapsed ? 'mx-auto' : ''}`}
            >
              <ReadsifyLogo collapsed={collapsed} subtitle="Digital Library" />
            </NavLink>

            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#5E6E68] hover:bg-[#F7F8F2]"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Scroll Area */}
          <nav className="flex-1 overflow-y-auto p-2.5 scrollbar-none">
            {renderNavLinks(collapsed, true)}
          </nav>
        </div>

        {/* Bottom Collapse & Logout */}
        <div className="p-2.5 border-t border-[#E4EAE6] space-y-1 flex-shrink-0">
          <button
            onClick={() => setCollapsed((v) => !v)}
            className={`hidden lg:flex w-full items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-[#5E6E68] hover:bg-[#F7F8F2] hover:text-[#13261F] transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>

          <button
            onClick={logout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Sticky Top Navbar */}
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-[#E4EAE6] px-4 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 text-[#5E6E68] hover:text-[#143D30] hover:bg-[#F7F8F2] rounded-xl"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex-1 max-w-lg">
              <GlobalSearch />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <NotificationDropdown />
            <div className="h-5 w-[1px] bg-[#E4EAE6]" />
            <ProfileDropdown />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-[1360px] mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
