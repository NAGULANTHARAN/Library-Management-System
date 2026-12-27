import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import {
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  LayoutGrid,
  List as ListIcon,
  User as UserIcon
} from 'lucide-react';
import { BookCard } from '../../components/books/BookCard';
import { BookCardSkeleton } from '../../components/common/Skeleton';
import { PageHeader, PageTransition, EmptyState } from '../../components/common/MotionPrimitives';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

export const ExploreBooksPage = () => {
  const [searchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [authorFilter, setAuthorFilter] = useState(searchParams.get('author') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [downloadableOnly, setDownloadableOnly] = useState(false);
  const [sortBy, setSortBy] = useState('year_desc');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [wishlistIds, setWishlistIds] = useState(new Set());

  // Sync URL query params when navigated from header search or category chips
  useEffect(() => {
    const s = searchParams.get('search');
    const c = searchParams.get('category');
    const a = searchParams.get('author');
    if (s !== null) setSearch(s);
    if (c !== null) setSelectedCategory(c);
    if (a !== null) setAuthorFilter(a);
  }, [searchParams]);

  const fetchMetadata = async () => {
    try {
      const [catRes, wishRes] = await Promise.all([
        api.get('/books/categories'),
        api.get('/wishlist')
      ]);
      if (catRes.data.success) setCategories(catRes.data.data || []);
      if (wishRes.data.success) {
        setWishlistIds(new Set((wishRes.data.data || []).map((b) => b._id)));
      }
    } catch {}
  };

  const fetchBooks = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/books', {
        params: {
          search: search.trim() || undefined,
          author: authorFilter.trim() || undefined,
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          language: 'en',
          downloadable: downloadableOnly ? 'true' : undefined,
          sortBy,
          page,
          limit: 20
        }
      });
      if (res.data.success) {
        setBooks(res.data.data || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalCount(res.data.total || 0);
      }
    } catch {
      setErrorMsg('Unable to load library catalog right now.');
      toast.error('Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, authorFilter, selectedCategory, downloadableOnly, sortBy]);

  useEffect(() => {
    fetchBooks();
  }, [search, authorFilter, selectedCategory, downloadableOnly, sortBy, page]);

  const displayedBooks = books;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(authorFilter.trim()) ||
    selectedCategory !== 'all' ||
    downloadableOnly;

  const resetFilters = () => {
    setSearch('');
    setAuthorFilter('');
    setSelectedCategory('all');
    setDownloadableOnly(false);
    setSortBy('year_desc');
    setPage(1);
  };

  const handleToggleWishlist = async (bookId) => {
    try {
      const res = await api.post('/wishlist/toggle', { bookId });
      if (res.data.success) {
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (res.data.isWishlisted) next.add(bookId);
          else next.delete(bookId);
          return next;
        });
        toast.success(res.data.message);
      }
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="Catalog Directory"
        title="Explore Library Books"
        subtitle="Filter by genre, language, author, or format across our open-access digital and physical holdings."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#143D30] bg-[#F7F8F2] px-3.5 py-2 rounded-2xl border border-[#E4EAE6]">
              {totalCount} books
            </span>
            <div className="flex items-center gap-1 bg-[#F7F8F2] p-1 rounded-2xl border border-[#E4EAE6]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-xl transition-all ${
                  viewMode === 'grid' ? 'bg-white shadow-sm text-[#143D30]' : 'text-[#5E6E68]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-1.5 rounded-xl transition-all ${
                  viewMode === 'list' ? 'bg-white shadow-sm text-[#143D30]' : 'text-[#5E6E68]'
                }`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      />

      {/* Faceted Search & Filter Bar */}
      <div className="surface-card p-4 md:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E6E68]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, keyword, subject, or ISBN..."
              className="input-field pl-10"
            />
          </div>

          <div className="relative">
            <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E6E68]" />
            <input
              type="text"
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              placeholder="Filter by author..."
              className="input-field pl-10"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field"
          >
            <option value="year_desc">Sort: Year (Newest First)</option>
            <option value="year_asc">Sort: Year (Oldest First)</option>
            <option value="popular">Sort: Most Popular</option>
            <option value="recent">Sort: Recently Added</option>
            <option value="downloads">Sort: Most Downloaded</option>
            <option value="title_asc">Sort: Title (A - Z)</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field w-auto min-w-[160px]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.bookCount})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setDownloadableOnly((v) => !v)}
            className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
              downloadableOnly
                ? 'bg-[#143D30] text-white border-[#143D30]'
                : 'bg-[#F7F8F2] text-[#13261F] border-[#E4EAE6] hover:bg-[#E4EAE6]/50'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Downloadable</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs font-bold text-[#257A63] hover:text-[#143D30] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-[#F7F8F2]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : displayedBooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Matching Books Found"
          description="Try broadening your search terms or clearing one of your active filters."
          action={
            hasActiveFilters ? (
              <button onClick={resetFilters} className="btn-primary">
                Reset All Filters
              </button>
            ) : null
          }
        />
      ) : viewMode === 'list' ? (
        <div className="space-y-4">
          {displayedBooks.map((b) => (
            <BookCard
              key={b._id}
              book={b}
              variant="list"
              isWishlisted={wishlistIds.has(b._id)}
              onWishlistToggle={handleToggleWishlist}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {displayedBooks.map((b) => (
            <BookCard
              key={b._id}
              book={b}
              variant="grid"
              isWishlisted={wishlistIds.has(b._id)}
              onWishlistToggle={handleToggleWishlist}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="surface-card px-5 py-3 flex items-center justify-between">
          <span className="text-xs text-[#5E6E68]">
            Page <strong className="text-[#13261F]">{page}</strong> of {totalPages} ({totalCount} results)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary p-2 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-secondary p-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </PageTransition>
  );
};
