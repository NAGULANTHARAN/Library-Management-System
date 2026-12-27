import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ACCESS_META } from '../../utils/accessHelpers';
import { usePageMeta } from '../../utils/seo';
import { BLOG_POSTS } from '../../data/blogs';
import { HeroIllustration } from '../../components/public/HeroIllustration';
// import { StorytellingShowcase } from '../../components/public/StorytellingShowcase';
import { PublicBookPreviewModal } from '../../components/public/PublicBookPreviewModal';

const PRIORITY_CATEGORIES = [
  'love & romance',
  'heartbreak & breakup',
  'heartbreak',
  'emotional fiction',
  'philosophical fiction',
  'life & relationships',
  'family & relationships',
  'life stories',
  'meaningful short stories',
  'classic romantic novels'
];

const prioritizeStoryBooks = (books) => {
  const validEnglish = books.filter(
    (b) =>
      b &&
      b.isPublished !== false &&
      b.bookStatus !== 'Archived' &&
      String(b.language || '').toLowerCase() === 'en'
  );

  const scoreBook = (book) => {
    const cat = String(book.categoryName || book.category?.name || '').toLowerCase();
    const cats = Array.isArray(book.categories) ? book.categories.map((c) => String(c).toLowerCase()) : [];
    const haystack = [cat, ...cats].join(' ');
    const matchIndex = PRIORITY_CATEGORIES.findIndex((p) => haystack.includes(p));
    const hasCover = book.coverImage ? 1 : 0;
    return (matchIndex >= 0 ? 100 - matchIndex : 0) + hasCover * 10;
  };

  return [...validEnglish].sort((a, b) => scoreBook(b) - scoreBook(a)).slice(0, 10);
};

export const LandingPage = () => {
  usePageMeta({
    title: 'Readsify — Your Next Chapter Starts Here',
    description:
      'Discover English novels, meaningful stories and a beautiful digital reading experience with Readsify.',
    path: '/'
  });

  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const booksScrollerRef = useRef(null);

  const [recentBooks, setRecentBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);

  // Smooth scroll when landing with hash (/#books or /#blogs)
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    const fetchRecentBooks = async () => {
      setBooksLoading(true);
      setBooksError(false);
      try {
        const res = await api.get('/books/recent', { params: { limit: 30 } });
        if (active && res.data?.success && Array.isArray(res.data.data)) {
          setRecentBooks(prioritizeStoryBooks(res.data.data));
        }
      } catch {
        if (active) setBooksError(true);
      } finally {
        if (active) setBooksLoading(false);
      }
    };
    fetchRecentBooks();
    return () => {
      active = false;
    };
  }, []);

  const scrollToBooks = () => {
    const el = document.getElementById('books');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollBooksCarousel = (direction) => {
    if (!booksScrollerRef.current) return;
    const container = booksScrollerRef.current;
    container.scrollBy({
      left: direction * Math.max(280, container.clientWidth * 0.72),
      behavior: 'smooth'
    });
  };

  const handleBookClick = (book) => {
    if (isAuthenticated && user?.role === 'user') {
      navigate(`/user/books/${book._id}`);
      return;
    }
    setSelectedBook(book);
  };

  return (
    <div className="bg-white">
      {/* 2. Redesigned Hero Section */}
      <section className="pt-14 sm:pt-20 pb-16 sm:pb-24 px-5 sm:px-8 bg-gradient-to-b from-[#FFFFFF] via-[#FCFDFB] to-[#FFFFFF]">
        <div className="max-w-5xl mx-auto text-center space-y-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6 max-w-3xl mx-auto"
          >
            <h1 className="font-editorial text-4xl sm:text-5xl md:text-[60px] font-bold text-[#13261F] leading-[1.08] tracking-tight">
              Every story begins with a page.
            </h1>

            <p className="text-base sm:text-lg text-[#55665F] max-w-xl mx-auto leading-relaxed">
              Discover stories that move you, perspectives that inspire you, and a little escape from the everyday.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-sm font-semibold transition-all duration-200 shadow-[0_10px_28px_-10px_rgba(20,61,48,0.42)] hover:shadow-[0_14px_32px_-10px_rgba(20,61,48,0.5)]"
              >
                <span>Start Reading</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={scrollToBooks}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#F7F8F6] text-[#13261F] border border-[#DCE3DF] text-sm font-semibold transition-colors duration-200"
              >
                <span>Explore Books</span>
              </button>
            </div>
          </motion.div>

          <HeroIllustration />
        </div>
      </section>

      {/* 3. Creative Storytelling Showcase */}
      {/* <StorytellingShowcase
        books={recentBooks}
        onSelectBook={handleBookClick}
        isAuthenticated={isAuthenticated}
        userRole={user?.role}
      /> */}

      {/* 4. Recently Added Books (Max 10) */}
      <section id="books" className="py-20 sm:py-24 px-5 sm:px-8 bg-white border-t border-[#F0F3F1]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F7F5] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
                Recently Added
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#13261F]">
                Find your next favourite story.
              </h2>
              <p className="text-sm sm:text-base text-[#5E6E68] leading-relaxed">
                Explore a handpicked collection of stories about love, life, relationships and everything in between.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0">
              {recentBooks.length > 0 && (
                <div className="hidden sm:flex items-center gap-1.5 mr-1">
                  <button
                    type="button"
                    onClick={() => scrollBooksCarousel(-1)}
                    aria-label="Scroll recently added books left"
                    className="w-9 h-9 rounded-full border border-[#E4EAE6] bg-white hover:bg-[#143D30] hover:text-white text-[#13261F] flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollBooksCarousel(1)}
                    aria-label="Scroll recently added books right"
                    className="w-9 h-9 rounded-full border border-[#E4EAE6] bg-white hover:bg-[#143D30] hover:text-white text-[#13261F] flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <Link
                to={isAuthenticated ? (user?.role === 'admin' ? '/admin/books' : '/user/explore') : '/login'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors"
              >
                <span>Explore All Books</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {booksLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {[...Array(5)].map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-3xl border border-[#ECEFED] bg-[#FAFBF9] p-3.5 animate-pulse space-y-3"
                >
                  <div className="aspect-[2/3] rounded-2xl bg-[#E8EEEC]" />
                  <div className="h-3.5 rounded-full bg-[#E8EEEC] w-4/5" />
                  <div className="h-3 rounded-full bg-[#E8EEEC] w-3/5" />
                </div>
              ))}
            </div>
          ) : recentBooks.length > 0 ? (
            <div
              ref={booksScrollerRef}
              className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-none"
            >
              {recentBooks.map((book) => {
                const authorName =
                  book.author || (Array.isArray(book.authors) && book.authors.join(', ')) || 'Unknown Author';
                const categoryName = book.categoryName || book.category?.name || 'Literature';
                const accessMeta = ACCESS_META[book.accessType] || {
                  label: 'Catalog',
                  shortLabel: 'Catalog',
                  pillClass: 'bg-[#F3F6F4] text-[#143D30] border-[#DCE5E0]'
                };

                return (
                  <button
                    key={book._id}
                    type="button"
                    onClick={() => handleBookClick(book)}
                    className="w-[205px] sm:w-[220px] flex-shrink-0 snap-start text-left group rounded-3xl border border-[#E6EBE8] bg-white p-3.5 hover:border-[#C8D7CF] hover:shadow-[0_18px_36px_-18px_rgba(19,38,31,0.18)] transition-all duration-200 flex flex-col"
                  >
                    <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#F5F7F6] border border-[#EDF1EE] mb-3.5">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#6B7A74]">
                          <BookOpen className="w-7 h-7 mb-2 opacity-60" />
                          <span className="font-editorial text-xs font-bold line-clamp-3">
                            {book.title}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#257A63] truncate">
                          {categoryName}
                        </p>
                        <h3 className="font-editorial text-sm font-bold text-[#13261F] mt-1 line-clamp-2 leading-snug group-hover:text-[#143D30]">
                          {book.title}
                        </h3>
                        <p className="text-xs text-[#5E6E68] mt-1 truncate">
                          {authorName}
                        </p>
                      </div>

                      <div>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${accessMeta.pillClass}`}
                        >
                          {accessMeta.label}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E6EBE8] bg-[#FAFBF9] p-10 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-[#257A63] mx-auto opacity-80" />
              <h3 className="font-editorial text-lg font-bold text-[#13261F]">
                {booksError
                  ? 'Catalog preview is temporarily unavailable'
                  : 'Verified stories are being prepared'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5E6E68] max-w-md mx-auto">
                Sign in to browse the full Readsify English catalog or explore available editions.
              </p>
              <div className="pt-1">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#143D30] text-white text-xs font-semibold"
                >
                  <span>Sign In to Explore</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Preserved Journey / Journal Section */}
      <section id="blogs" className="py-20 sm:py-24 px-5 sm:px-8 bg-[#FAFBF9] border-t border-[#EDF1EE]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E4EAE6] text-[#257A63] text-[11px] font-semibold uppercase tracking-widest">
                Journal
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#13261F]">
                Beyond the pages.
              </h2>
              <p className="text-sm sm:text-base text-[#5E6E68] leading-relaxed">
                Thoughts on reading, stories, relationships and the ideas that stay with us.
              </p>
            </div>

            <Link
              to="/blogs"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#F3F6F4] text-[#13261F] border border-[#DCE3DF] text-xs font-semibold transition-colors self-start sm:self-auto"
            >
              <span>All Articles</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BLOG_POSTS.slice(0, 3).map((post) => (
              <article
                key={post.slug}
                className="bg-white rounded-3xl border border-[#E5EAE7] overflow-hidden hover:shadow-[0_18px_36px_-18px_rgba(19,38,31,0.14)] transition-all duration-200 flex flex-col"
              >
                <div
                  className="h-44 p-6 flex flex-col justify-between border-b"
                  style={{
                    backgroundColor: post.coverTheme.bg,
                    borderColor: post.coverTheme.border
                  }}
                >
                  <span
                    className="self-start px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: post.coverTheme.tagBg,
                      color: post.coverTheme.tagText
                    }}
                  >
                    {post.category}
                  </span>
                  <div className="flex items-end justify-between">
                    <div className="space-y-1.5 w-3/4">
                      <div className="h-1.5 rounded-full bg-black/10 w-2/3" />
                      <div className="h-1.5 rounded-full bg-black/5 w-1/2" />
                    </div>
                    <BookOpen className="w-6 h-6 opacity-35 text-[#13261F]" />
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B7A74]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{post.readingTime}</span>
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-[#13261F] leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5E6E68] leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <Link
                    to={`/blogs/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D30] hover:text-[#257A63] transition-colors"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call-to-Action Section */}
      <section className="py-20 sm:py-24 px-5 sm:px-8 bg-white">
        <div className="max-w-4xl mx-auto rounded-[32px] border border-[#E5EAE7] bg-[#FAFBF9] px-6 sm:px-12 py-12 sm:py-16 text-center space-y-5 relative overflow-hidden">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-white border border-[#E4EAE6] flex items-center justify-center text-[#143D30] shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#13261F]">
            Your next chapter starts here.
          </h2>
          <p className="text-sm sm:text-base text-[#5E6E68] max-w-xl mx-auto leading-relaxed">
            Make time for stories that inspire you, move you and stay with you.
          </p>
          <div className="pt-2">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-sm font-semibold transition-all duration-200 shadow-[0_10px_28px_-10px_rgba(20,61,48,0.4)]"
            >
              <span>Start Reading for Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <PublicBookPreviewModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        isAuthenticated={isAuthenticated}
        userRole={user?.role}
      />
    </div>
  );
};
