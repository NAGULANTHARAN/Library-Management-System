import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Globe, Sparkles, Search } from 'lucide-react';
import { BookCard } from '../../components/books/BookCard';
import { BookCardSkeleton } from '../../components/common/Skeleton';
import { PageTransition, PageHeader, EmptyState } from '../../components/common/MotionPrimitives';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'Love & Romance',
  'Heartbreak & Breakup',
  'Emotional Fiction',
  'Philosophical Fiction',
  'Psychological Fiction',
  'Friendship',
  'Family & Relationships',
  'Life Stories',
  'Healing & Hope',
  'Meaningful Short Stories',
  'Classic Romantic Novels'
];

export const OnlineDiscoveryPage = () => {
  const [activeCategory, setActiveCategory] = useState('Love & Romance');
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCategoryBooks = async (cat) => {
    setLoading(true);
    try {
      const res = await api.get('/external-books/recent', {
        params: { category: cat }
      });
      if (res.data.success) {
        const list = Array.isArray(res.data.data) ? res.data.data : (res.data.data?.books || []);
        setBooks(list);
      }
    } catch {
      toast.error('Failed to load external books');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const res = await api.get('/external-books/search', {
        params: { query: searchQuery.trim(), source: 'all' }
      });
      if (res.data.success) {
        const list = Array.isArray(res.data.data) ? res.data.data : (res.data.data?.books || []);
        setBooks(list);
      }
    } catch {
      toast.error('External API search error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchQuery) {
      fetchCategoryBooks(activeCategory);
    }
  }, [activeCategory]);

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        eyebrow="External Repositories"
        title="Online Book Discovery"
        subtitle="Query live bibliographic metadata from Open Library across millions of global titles."
      />

      <div className="surface-card p-5 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5E6E68]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Open Library by title, author, or keyword..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary px-6">
            Search Open Library
          </button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSearchQuery('');
                setActiveCategory(cat);
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat && !searchQuery
                  ? 'bg-[#143D30] text-white shadow-sm'
                  : 'bg-[#F7F8F2] border border-[#E4EAE6] text-[#5E6E68] hover:text-[#13261F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex items-center gap-2.5 text-xs text-[#143D30]">
        <Sparkles className="w-4 h-4 text-[#E5A93B] flex-shrink-0" />
        <span>
          External discovery results come live from Open Library. Full readable & downloadable editions are browsable directly in{' '}
          <strong>Explore Books</strong>.
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No External Results"
          description="Open Library returned no matches for this query right now."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {books.map((b) => (
            <BookCard key={b.externalId || b.title} book={{ ...b, isExternal: true }} />
          ))}
        </div>
      )}
    </PageTransition>
  );
};
