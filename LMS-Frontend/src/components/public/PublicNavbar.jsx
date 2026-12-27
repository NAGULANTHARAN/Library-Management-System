import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ReadsifyMark } from '../common/BrandLogo';

const NAV_ITEMS = [
  { label: 'Home', to: '/', type: 'route' },
  { label: 'Blogs', to: '/blogs', type: 'route' },
  { label: 'Books', to: '/#books', sectionId: 'books', type: 'section' }
];

export const PublicNavbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleNavClick = (item, e) => {
    setMobileOpen(false);
    if (item.type === 'section') {
      e.preventDefault();
      if (location.pathname === '/') {
        const el = document.getElementById(item.sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        navigate(`/#${item.sectionId}`);
      }
      return;
    }

    if (item.to === '/' && location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isActiveItem = (item) => {
    if (item.to === '/blogs') {
      return location.pathname.startsWith('/blogs');
    }
    if (item.to === '/') {
      return location.pathname === '/' && !location.hash;
    }
    return location.pathname === '/' && location.hash === `#${item.sectionId}`;
  };

  return (
    <header className="sticky top-3 z-50 px-4 sm:px-6 pointer-events-none">
      <div className="max-w-5xl mx-auto pointer-events-auto">
        <div
          className={`flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 rounded-full border transition-all duration-300 ${
            scrolled
              ? 'bg-white/95 backdrop-blur-md border-[#E2E8E4] shadow-[0_12px_32px_-12px_rgba(19,38,31,0.12)]'
              : 'bg-white/90 backdrop-blur-md border-[#E6EBE8] shadow-[0_6px_24px_-10px_rgba(19,38,31,0.08)]'
          }`}
        >
          {/* Left: Readsify Logo */}
          <Link
            to="/"
            onClick={(e) => handleNavClick({ to: '/', type: 'route' }, e)}
            className="flex items-center gap-2.5 group flex-shrink-0"
            aria-label="Readsify Home"
          >
            <ReadsifyMark className="w-8 h-8 rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-[1.03]" />
            <span className="font-editorial text-lg font-bold tracking-tight text-[#13261F]">
              Readsify
            </span>
          </Link>

          {/* Center: Home, Blogs, Books */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = isActiveItem(item);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={(e) => handleNavClick(item, e)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 ${
                    active
                      ? 'bg-[#F3F6F4] text-[#143D30]'
                      : 'text-[#52625C] hover:text-[#13261F] hover:bg-[#F7F9F8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Sign Up + Mobile Toggle */}
          <div className="flex items-center gap-2">
            <Link
              to="/register"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors duration-200 shadow-sm"
            >
              Sign Up
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E5EAE7] bg-white text-[#13261F] hover:bg-[#F7F9F8] transition-colors"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="md:hidden mt-2.5 p-3 rounded-3xl bg-white/95 backdrop-blur-md border border-[#E5EAE7] shadow-[0_16px_40px_-12px_rgba(19,38,31,0.14)]"
            >
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={(e) => handleNavClick(item, e)}
                    className={`px-4 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                      isActiveItem(item)
                        ? 'bg-[#F3F6F4] text-[#143D30]'
                        : 'text-[#394A43] hover:bg-[#F7F9F8]'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="pt-2 mt-1 border-t border-[#E5EAE7]">
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-sm font-semibold transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
