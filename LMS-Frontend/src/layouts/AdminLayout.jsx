import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  DownloadCloud,
  Tags,
  Users,
  FileBarChart2,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationDropdown } from '../components/layout/NotificationDropdown';
import { ProfileDropdown } from '../components/layout/ProfileDropdown';
import { ReadsifyLogo } from '../components/common/BrandLogo';

const ADMIN_GROUPS = [
  {
    heading: 'Overview',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Reports', path: '/admin/reports', icon: FileBarChart2 }
    ]
  },
  {
    heading: 'Catalog & Sources',
    items: [
      { label: 'Book Management', path: '/admin/books', icon: BookOpen },
      { label: 'Book Sources', path: '/admin/book-sources', icon: DownloadCloud },
      { label: 'Categories', path: '/admin/categories', icon: Tags }
    ]
  },
  {
    heading: 'Administration',
    items: [
      { label: 'Members', path: '/admin/members', icon: Users },
      { label: 'Notifications', path: '/admin/notifications', icon: Bell },
      { label: 'Settings', path: '/admin/settings', icon: Settings }
    ]
  }
];

export const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-[#F7F8F2] text-[#13261F]">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#0D2B22]/45 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Compact Collapsible Botanical Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 bg-[#143D30] text-white flex flex-col justify-between transition-all duration-200 shadow-elevated ${
          collapsed ? 'w-[72px]' : 'w-[236px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 flex items-center justify-between px-3.5 border-b border-white/10 flex-shrink-0">
            <NavLink
              to="/admin/dashboard"
              className={`flex items-center min-w-0 ${collapsed ? 'mx-auto' : ''}`}
            >
              <ReadsifyLogo collapsed={collapsed} subtitle="Admin Console" darkSurface />
            </NavLink>

            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 text-white/80 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-4 scrollbar-none">
            {ADMIN_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-1">
                {!collapsed && (
                  <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-200/60 mb-1">
                    {group.heading}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-medium transition-all duration-150 ${
                          collapsed ? 'justify-center px-2' : ''
                        } ${
                          isActive
                            ? 'bg-[#257A63] text-white shadow-sm font-semibold'
                            : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-2.5 border-t border-white/10 space-y-1 flex-shrink-0">
          <button
            onClick={() => setCollapsed((v) => !v)}
            className={`hidden lg:flex w-full items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-medium text-emerald-100/80 hover:bg-white/10 hover:text-white transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>

          <button
            onClick={logout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-red-200 hover:bg-red-900/40 hover:text-red-100 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-[#E4EAE6] px-4 md:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 text-[#5E6E68] hover:text-[#143D30] hover:bg-[#F7F8F2] rounded-xl"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm font-bold text-[#13261F]">Library Administration</h2>
              <p className="text-[11px] text-[#5E6E68] hidden sm:block">
                Manage digital sources, catalog inventory, circulation, and members
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
