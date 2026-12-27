import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight,
  Sparkles,
  BookOpenCheck,
  Heart,
  Compass,
  Tag
} from 'lucide-react';
import { BookCard } from '../../components/books/BookCard';
import { BookCardSkeleton } from '../../components/common/Skeleton';
import { PageTransition, SectionCarousel } from '../../components/common/MotionPrimitives';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export const UserDashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [sections, setSections] = useState({});
  const [categories, setCategories] = useState([]);
  const [continueReading, setContinueReading] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState(new Set());

  const fetchDashboardData = async () => {
    try {
      const recentIds = (() => {
        try {
          return JSON.parse(localStorage.getItem('lms_recent_reads') || '[]').slice(0, 4);
        } catch {
          return [];
        }
      })();

      const [sectionsRes, wishlistRes, catsRes] = await Promise.all([
        api.get('/books/sections'),
        api.get('/wishlist'),
        api.get('/books/categories')
      ]);

      if (sectionsRes.data.success && sectionsRes.data.data) setSections(sectionsRes.data.data);
      if (catsRes.data.success) setCategories((catsRes.data.data || []).slice(0, 16));
      if (wishlistRes.data.success) {
        setWishlistIds(new Set((wishlistRes.data.data || []).map((b) => b._id)));
      }

      if (recentIds.length > 0) {
        const recentBookResponses = await Promise.all(
          recentIds.map((rid) => api.get(`/books/${rid}`).catch(() => null))
        );
        const validRecent = recentBookResponses
          .filter(
            (r) =>
              r?.data?.success &&
              r.data.data &&
              r.data.data.isPublished !== false &&
              r.data.data.bookStatus !== 'Archived' &&
              r.data.data.language === 'en'
          )
          .map((r) => r.data.data);
        setContinueReading(validRecent);
        try {
          const validIds = validRecent.map((b) => b._id);
          localStorage.setItem('lms_recent_reads', JSON.stringify(validIds));
        } catch {}
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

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

  const renderCard = (book) => (
    <BookCard
      key={book._id}
      book={book}
      isWishlisted={wishlistIds.has(book._id)}
      onWishlistToggle={handleToggleWishlist}
    />
  );

  const displayName = user?.fullName || user?.name || 'Reader';

  return (
    <PageTransition className="space-y-10">
      {/* Editorial Hero Discovery Banner */}
      <section className="relative overflow-hidden bg-[#143D30] text-white p-7 sm:p-10 md:p-12 rounded-3xl shadow-elevated">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-10 bg-[radial-gradient(#E5A93B_1.5px,transparent_1.5px)] [background-size:18px_18px] pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-100 text-[11px] font-semibold mb-4 border border-white/15 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#E5A93B]" />
            <span>Welcome back, {displayName}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold font-editorial text-white leading-[1.15] mb-3">
            Your sanctuary for love stories, emotional fiction & timeless tales.
          </h1>
          <p className="text-emerald-100/85 text-xs sm:text-sm leading-relaxed mb-6 max-w-xl">
            Read verified English romantic novels, heartbreak classics, philosophical fiction, and meaningful life stories online or download permitted editions.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/user/explore" className="btn-accent px-5 py-3">
              <BookOpenCheck className="w-4 h-4" />
              <span>Browse Digital Library</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/user/explore?category=Love%20%26%20Romance"
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-all border border-white/20 inline-flex items-center gap-2"
            >
              <Heart className="w-4 h-4 text-[#E5A93B]" />
              <span>Love & Heartbreak</span>
            </Link>
            <Link
              to="/user/online-discovery"
              className="px-5 py-3 rounded-2xl bg-white/5 hover:bg-white/15 text-emerald-100 text-xs font-semibold transition-all border border-white/10 inline-flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>External Discovery</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Explore Categories Strip */}
      {categories.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-editorial text-[#13261F] flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#257A63]" />
              <span>Explore Categories</span>
            </h2>
            <Link to="/user/explore" className="text-xs font-bold text-[#257A63] hover:underline">
              All Categories
            </Link>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/user/explore?category=${encodeURIComponent(cat.name)}`}
                className="px-4 py-2 rounded-full bg-white border border-[#E4EAE6] hover:border-[#257A63] hover:bg-[#143D30] hover:text-white text-xs font-semibold text-[#13261F] whitespace-nowrap transition-all shadow-soft"
              >
                {cat.name} <span className="opacity-60 font-mono text-[10px] ml-1">{cat.bookCount}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Continue Reading (User's Real Recently Opened Books) */}
      {continueReading.length > 0 && (
        <SectionCarousel
          title="Continue Reading"
          subtitle="Pick up right where you left off"
          itemCount={continueReading.length}
        >
          {continueReading.map(renderCard)}
        </SectionCarousel>
      )}

      {/* Discovery Carousels from Real MongoDB Atlas Collections */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          <SectionCarousel
            title="Discover Love Stories"
            subtitle="Romantic journeys, first love, and second chances"
            viewAllTo="/user/explore?category=Love%20%26%20Romance"
            itemCount={(sections.discoverLoveStories || []).length}
          >
            {(sections.discoverLoveStories || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Heartbreak & Lost Love"
            subtitle="Poignant tales of unrequited love, longing, and tragedy"
            viewAllTo="/user/explore?category=Heartbreak%20%26%20Breakup"
            itemCount={(sections.heartbreakLostLove || []).length}
          >
            {(sections.heartbreakLostLove || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Emotional Stories"
            subtitle="Deeply moving fiction exploring human vulnerability and empathy"
            viewAllTo="/user/explore?category=Emotional%20Fiction"
            itemCount={(sections.emotionalStories || []).length}
          >
            {(sections.emotionalStories || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Stories About Life"
            subtitle="Family bonds, coming-of-age journeys, and self-discovery"
            viewAllTo="/user/explore?category=Life%20Stories"
            itemCount={(sections.storiesAboutLife || []).length}
          >
            {(sections.storiesAboutLife || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Philosophical Fiction"
            subtitle="Thought-provoking narratives on meaning, identity, and conscience"
            viewAllTo="/user/explore?category=Philosophical%20Fiction"
            itemCount={(sections.philosophicalFiction || []).length}
          >
            {(sections.philosophicalFiction || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Love, Loss & Healing"
            subtitle="Stories of resilience, redemption, compassion, and hope"
            viewAllTo="/user/explore?category=Healing%20%26%20Hope"
            itemCount={(sections.loveLossHealing || []).length}
          >
            {(sections.loveLossHealing || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Friendship & Relationships"
            subtitle="Enduring loyalty, companionship, and human connection"
            viewAllTo="/user/explore?category=Friendship"
            itemCount={(sections.friendshipRelationships || []).length}
          >
            {(sections.friendshipRelationships || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Meaningful Short Stories"
            subtitle="Compact literary gems with lasting emotional resonance"
            viewAllTo="/user/explore?category=Meaningful%20Short%20Stories"
            itemCount={(sections.meaningfulShortStories || []).length}
          >
            {(sections.meaningfulShortStories || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Classic Romance"
            subtitle="Enduring romantic masterpieces across generations"
            viewAllTo="/user/explore?category=Classic%20Romantic%20Novels"
            itemCount={(sections.classicRomance || []).length}
          >
            {(sections.classicRomance || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Popular Stories"
            subtitle="Most read and downloaded English storytelling works"
            viewAllTo="/user/explore"
            itemCount={(sections.popularBooks || []).length}
          >
            {(sections.popularBooks || []).map(renderCard)}
          </SectionCarousel>

          <SectionCarousel
            title="Recently Added Books"
            subtitle="Newest verified English editions synced to our library"
            viewAllTo="/user/explore"
            itemCount={(sections.recentlyAdded || []).length}
          >
            {(sections.recentlyAdded || []).map(renderCard)}
          </SectionCarousel>
        </div>
      )}
    </PageTransition>
  );
};
