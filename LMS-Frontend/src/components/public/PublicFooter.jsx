import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const InstagramIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YoutubeIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

export const PublicFooter = () => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [recentTitles, setRecentTitles] = useState([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNotice, setNewsletterNotice] = useState({ type: '', text: '' });

  const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL || '';
  const youtubeUrl = import.meta.env.VITE_YOUTUBE_URL || '';

  useEffect(() => {
    let active = true;
    api
      .get('/books/recent', { params: { limit: 10 } })
      .then((res) => {
        if (!active || !res.data?.success || !Array.isArray(res.data.data)) return;
        const englishBooks = res.data.data
          .filter(
            (b) =>
              b &&
              b.isPublished !== false &&
              b.bookStatus !== 'Archived' &&
              String(b.language || '').toLowerCase() === 'en'
          )
          .slice(0, 5);
        setRecentTitles(englishBooks);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleBooksLink = (e) => {
    if (isAuthenticated && user?.role === 'user') return;
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('books');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/#books');
    }
  };

  const handleHomeLink = (e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!EMAIL_REGEX.test(cleaned)) {
      setNewsletterNotice({
        type: 'error',
        text: 'Please enter a valid email address.'
      });
      return;
    }

    // No backend newsletter subscription endpoint is currently implemented.
    setNewsletterNotice({
      type: 'info',
      text: 'Newsletter subscription is not yet connected to a backend service.'
    });
  };

  const booksRoute = isAuthenticated && user?.role === 'user' ? '/user/explore' : '/#books';

  return (
    <footer className="bg-[#F8F7F4] text-[#171713] border-t border-[#E6E3DC]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-16 pb-10 sm:pb-12">
        {/* Top Section: Organized Navigation Columns + The Reading Letter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* EXPLORE */}
          <div className="lg:col-span-2 space-y-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B6A64]">
              Explore
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-[#2A2A25]">
              <li>
                <Link
                  to="/"
                  onClick={handleHomeLink}
                  className="hover:text-[#143D30] transition-colors"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link to="/blogs" className="hover:text-[#143D30] transition-colors">
                  Blogs
                </Link>
              </li>
              <li>
                <Link
                  to={booksRoute}
                  onClick={handleBooksLink}
                  className="hover:text-[#143D30] transition-colors"
                >
                  Books
                </Link>
              </li>
            </ul>
          </div>

          {/* COMPANY */}
          <div className="lg:col-span-2 space-y-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B6A64]">
              Company
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-[#2A2A25]">
              <li>
                <Link to="/about" className="hover:text-[#143D30] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#143D30] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* LEGAL */}
          <div className="lg:col-span-2 space-y-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B6A64]">
              Legal
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-[#2A2A25]">
              <li>
                <Link to="/privacy-policy" className="hover:text-[#143D30] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-[#143D30] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* BOOKS (5 Actual Recent Titles from Database) */}
          <div className="lg:col-span-2 space-y-3.5 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B6A64]">
              Books
            </p>
            {recentTitles.length > 0 ? (
              <ul className="space-y-2.5 text-sm font-medium text-[#2A2A25]">
                {recentTitles.map((book) => (
                  <li key={book._id} className="min-w-0">
                    <Link
                      to={`/user/books/${book._id}`}
                      className="block truncate hover:text-[#143D30] transition-colors"
                      title={book.title}
                    >
                      {book.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-2.5 text-sm font-medium text-[#2A2A25]">
                <li>
                  <Link
                    to={booksRoute}
                    onClick={handleBooksLink}
                    className="hover:text-[#143D30] transition-colors"
                  >
                    Browse Catalog
                  </Link>
                </li>
              </ul>
            )}
          </div>

          {/* THE READING LETTER */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6B6A64]">
              The Reading Letter
            </p>
            <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#171713] leading-snug">
              A little more reading. A little more meaning.
            </h3>
            <p className="text-xs sm:text-sm text-[#5A5953] leading-relaxed">
              A monthly collection of thoughtful stories, reading recommendations, and ideas worth keeping.
            </p>

            <form onSubmit={handleNewsletterSubmit} noValidate className="pt-1 space-y-2">
              <div className="flex items-center rounded-full border border-[#D4D0C7] bg-white px-4 py-1.5 focus-within:border-[#143D30] transition-colors">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address for The Reading Letter"
                  className="flex-1 min-w-0 bg-transparent text-sm text-[#171713] placeholder-[#86857E] outline-none py-1.5"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to The Reading Letter"
                  className="ml-2 w-8 h-8 rounded-full bg-[#171713] hover:bg-[#143D30] text-white flex items-center justify-center flex-shrink-0 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {newsletterNotice.text && (
                <p
                  className={`text-[11px] leading-relaxed ${
                    newsletterNotice.type === 'error' ? 'text-red-600' : 'text-[#6B6A64]'
                  }`}
                >
                  {newsletterNotice.text}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Thin Horizontal Divider */}
        <div className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-[#E4E1D9] flex flex-col md:flex-row md:items-end justify-between gap-8">
          {/* Bottom-Left: Large Editorial Wordmark */}
          <div className="min-w-0 overflow-hidden">
            <Link
              to="/"
              onClick={handleHomeLink}
              className="inline-block font-editorial font-bold tracking-tight text-[#171713] leading-[0.95] select-none"
              style={{ fontSize: 'clamp(2.85rem, 8vw, 5.75rem)' }}
              aria-label="Readsify Home"
            >
              Readsify<span className="text-[#257A63]">.</span>
            </Link>
          </div>

          {/* Bottom-Right: Social Icons Row + Copyright Below */}
          <div className="flex flex-col items-start md:items-end gap-3 flex-shrink-0">
            <div className="flex items-center gap-3">
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Readsify on Instagram"
                  className="w-9 h-9 rounded-full border border-[#DCD9D0] bg-white hover:border-[#143D30] text-[#171713] hover:text-[#143D30] flex items-center justify-center transition-colors"
                >
                  <InstagramIcon className="w-4 h-4" />
                </a>
              ) : (
                <span
                  role="img"
                  aria-label="Instagram (link not yet configured)"
                  title="Instagram link not configured yet"
                  className="w-9 h-9 rounded-full border border-[#DCD9D0] bg-white text-[#6B6A64] flex items-center justify-center"
                >
                  <InstagramIcon className="w-4 h-4" />
                </span>
              )}

              {youtubeUrl ? (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Readsify on YouTube"
                  className="w-9 h-9 rounded-full border border-[#DCD9D0] bg-white hover:border-[#143D30] text-[#171713] hover:text-[#143D30] flex items-center justify-center transition-colors"
                >
                  <YoutubeIcon className="w-4 h-4" />
                </a>
              ) : (
                <span
                  role="img"
                  aria-label="YouTube (link not yet configured)"
                  title="YouTube link not configured yet"
                  className="w-9 h-9 rounded-full border border-[#DCD9D0] bg-white text-[#6B6A64] flex items-center justify-center"
                >
                  <YoutubeIcon className="w-4 h-4" />
                </span>
              )}
            </div>

            <p className="text-xs text-[#6B6A64]">
              &copy; 2026 Readsify. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
