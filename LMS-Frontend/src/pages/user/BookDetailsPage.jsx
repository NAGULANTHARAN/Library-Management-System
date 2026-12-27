import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  Star,
  Heart,
  ExternalLink,
  ArrowLeft,
  Download,
  BookOpenCheck,
  ShieldCheck,
  Globe,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';
import { BookCard } from '../../components/books/BookCard';
import { PageTransition, SectionCarousel } from '../../components/common/MotionPrimitives';
import { Skeleton } from '../../components/common/Skeleton';
import {
  ACCESS_META,
  FULL_ACCESS_TYPES,
  getLanguageLabel,
  isSuspiciousRightsClaim
} from '../../utils/accessHelpers';
import toast from 'react-hot-toast';

export const BookDetailsPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [authorBooks, setAuthorBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [rightsExpanded, setRightsExpanded] = useState(false);
  const downloadRef = useRef(null);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const onOutside = (e) => {
      if (downloadRef.current && !downloadRef.current.contains(e.target)) {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [downloadMenuOpen]);

  const fetchBookDetails = async () => {
    setLoading(true);
    try {
      const [bookRes, wishRes] = await Promise.all([
        api.get(`/books/${id}`),
        api.get('/wishlist').catch(() => ({ data: { success: false } }))
      ]);

      if (bookRes.data.success) {
        const loadedBook = bookRes.data.data;
        setBook(loadedBook);
        setRelatedBooks(bookRes.data.relatedBooks || []);

        if (wishRes.data?.success && Array.isArray(wishRes.data.data)) {
          setIsWishlisted(wishRes.data.data.some((w) => w._id === loadedBook._id));
        }

        // Load more books by the same author if available
        const primaryAuthor = (loadedBook.authors && loadedBook.authors[0]) || loadedBook.author;
        if (primaryAuthor && primaryAuthor !== 'Unknown Author') {
          api
            .get('/books', { params: { author: primaryAuthor, limit: 8 } })
            .then((aRes) => {
              if (aRes.data.success) {
                setAuthorBooks((aRes.data.data || []).filter((b) => b._id !== loadedBook._id));
              }
            })
            .catch(() => {});
        } else {
          setAuthorBooks([]);
        }
      }
    } catch {
      toast.error('Failed to load book details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookDetails();
  }, [id]);

  const handleWishlist = async () => {
    try {
      const res = await api.post('/wishlist/toggle', { bookId: book._id });
      if (res.data.success) {
        setIsWishlisted(res.data.isWishlisted);
        toast.success(res.data.message);
      }
    } catch {
      toast.error('Wishlist update failed');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-5 w-32" />
        <div className="surface-card p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <Skeleton className="md:col-span-4 aspect-[2/3] rounded-2xl" />
          <div className="md:col-span-8 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="p-16 text-center surface-card max-w-xl mx-auto">
        <h2 className="text-xl font-editorial font-bold text-[#13261F]">Book Not Found</h2>
        <Link to="/user/explore" className="btn-primary mt-4">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;
  const isFullAccess = FULL_ACCESS_TYPES.includes(book.accessType) && book.isReadable;
  const isPreviewOnly = book.accessType === 'PREVIEW_ONLY';
  const isBorrowOnly = book.accessType === 'BORROW_ONLY';
  const suspiciousRights = isSuspiciousRightsClaim(book);
  const accessMeta = ACCESS_META[book.accessType];

  const downloadableFormats = (book.formats || []).filter((f) => f.canDownload);
  const readableFormats = (book.formats || []).filter((f) => f.canRead);
  const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';

  return (
    <PageTransition className="space-y-10 max-w-6xl mx-auto">
      <Link
        to="/user/explore"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#5E6E68] hover:text-[#143D30] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Library</span>
      </Link>

      {/* Main Split Card (Open Library + Libby Inspired) */}
      <div className="surface-card p-6 sm:p-8 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
        {/* Left Column: Cover + Primary Actions */}
        <div className="md:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[260px] aspect-[2/3] rounded-2xl overflow-hidden shadow-cover bg-[#F7F8F2] border border-[#E4EAE6]">
            {book.coverImage || book.thumbnail ? (
              <img
                src={book.coverImage || book.thumbnail}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#143D30]/10 to-[#E5A93B]/15 text-[#143D30]">
                <BookOpen className="w-12 h-12 opacity-40 mb-2" />
                <span className="font-editorial text-sm font-bold">{book.title}</span>
              </div>
            )}
          </div>

          {/* Primary Action Stack */}
          <div className="w-full max-w-[260px] mt-6 space-y-2.5">
            {isFullAccess && (
              <Link
                to={`/user/books/${book._id}/read`}
                className="btn-primary w-full py-3.5 text-xs shadow-md"
              >
                <BookOpenCheck className="w-4 h-4 text-[#E5A93B]" />
                <span>Read Online</span>
              </Link>
            )}

            {/* Single Download Button (format choices shown to Admin only) */}
            {isFullAccess && book.isDownloadable && downloadableFormats.length > 0 && (
              isAdmin ? (
                <div className="relative" ref={downloadRef}>
                  <button
                    type="button"
                    onClick={() => setDownloadMenuOpen((v) => !v)}
                    className="btn-secondary w-full py-3 justify-between px-4"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Download className="w-4 h-4 text-[#257A63]" />
                      <span>Download eBook</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 text-[#5E6E68] transition-transform ${downloadMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {downloadMenuOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-elevated border border-[#E4EAE6] py-1.5 z-30">
                      {downloadableFormats.map((fmt) => (
                        <a
                          key={fmt.type}
                          href={`${baseUrl}/books/${book._id}/download?format=${fmt.type}`}
                          onClick={() => setDownloadMenuOpen(false)}
                          className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-[#13261F] hover:bg-[#F7F8F2]"
                        >
                          <span>Download {fmt.type.toUpperCase()}</span>
                          <Download className="w-3.5 h-3.5 text-[#257A63]" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  href={`${baseUrl}/books/${book._id}/download?format=${
                    (downloadableFormats.find((f) => f.type === 'epub') || downloadableFormats[0]).type
                  }`}
                  className="btn-secondary w-full py-3 px-4"
                >
                  <Download className="w-4 h-4 text-[#257A63]" />
                  <span>Download eBook</span>
                </a>
              )
            )}

            {isPreviewOnly && (
              <>
                {(book.previewUrl || book.previewLink) && (
                  <a
                    href={book.previewUrl || book.previewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-accent w-full py-3"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Read Preview</span>
                  </a>
                )}
                {book.sourceUrl && (
                  <a
                    href={book.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary w-full py-2.5"
                  >
                    <Globe className="w-4 h-4" />
                    <span>Visit Official Source</span>
                  </a>
                )}
              </>
            )}

            {isBorrowOnly && (book.sourceUrl || book.previewUrl) && (
              <a
                href={book.sourceUrl || book.previewUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary w-full py-3 bg-indigo-600 hover:bg-indigo-700"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Borrow from Official Source</span>
              </a>
            )}

            <button onClick={handleWishlist} className="btn-secondary w-full py-2.5">
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-[#5E6E68]'}`} />
              <span>{isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
            </button>
          </div>
        </div>

        {/* Right Column: Editorial Metadata & Compact Rights */}
        <div className="md:col-span-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {book.categoryName && (
                <Link
                  to={`/user/explore?category=${encodeURIComponent(book.categoryName)}`}
                  className="text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-[#143D30] border border-emerald-200 hover:bg-emerald-100"
                >
                  {book.categoryName}
                </Link>
              )}
              {isAdmin && accessMeta && (
                <span className={`text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full border ${accessMeta.pillClass}`}>
                  {accessMeta.label}
                </span>
              )}
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#E5A93B]/20 text-[#13261F]">
                {getLanguageLabel(book.language)}
              </span>
              {isAdmin && suspiciousRights && (
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Flagged for Rights Review
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-editorial text-[#13261F] leading-tight">
              {book.title}
            </h1>
            {book.subtitle && <p className="text-sm text-[#5E6E68] mt-1.5">{book.subtitle}</p>}

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5E6E68]">
              <span>
                By{' '}
                <Link
                  to={`/user/explore?author=${encodeURIComponent(book.author)}`}
                  className="font-bold text-[#13261F] hover:text-[#257A63] underline-offset-2 hover:underline"
                >
                  {book.author}
                </Link>
              </span>
              {book.averageRating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {book.averageRating.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          {/* Clean Metadata Summary Strip */}
          <div className={`grid grid-cols-1 ${isAdmin ? 'sm:grid-cols-5' : 'sm:grid-cols-3'} gap-3 p-4 rounded-2xl bg-[#F7F8F2] border border-[#E4EAE6]`}>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#5E6E68] font-bold">Author</span>
              <p className="text-xs font-bold text-[#13261F] mt-0.5 truncate" title={book.author}>
                <Link
                  to={`/user/explore?author=${encodeURIComponent(book.author || '')}`}
                  className="hover:text-[#257A63] hover:underline underline-offset-2"
                >
                  {book.author || (Array.isArray(book.authors) && book.authors.join(', ')) || 'Unknown Author'}
                </Link>
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#5E6E68] font-bold">Year</span>
              <p className="text-xs font-bold text-[#13261F] mt-0.5">
                {book.publicationYear || book.publishedDate || 'Classic Edition'}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-[#5E6E68] font-bold">Language</span>
              <p className="text-xs font-bold text-[#13261F] mt-0.5">
                English
              </p>
            </div>
            {isAdmin && (
              <>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#5E6E68] font-bold">Formats</span>
                  <p className="text-xs font-bold text-[#13261F] mt-0.5 uppercase">
                    {readableFormats.length > 0 ? readableFormats.map((f) => f.type).join(' · ') : 'Metadata'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#5E6E68] font-bold">Source</span>
                  <p className="text-xs font-bold text-[#143D30] mt-0.5 capitalize">
                    {(book.source || 'catalog').replace(/_/g, ' ')}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5E6E68]">Synopsis</h2>
            <p className="text-sm text-[#13261F]/90 leading-relaxed whitespace-pre-line">
              {book.description || 'No detailed synopsis has been provided for this edition.'}
            </p>
          </div>

          {/* Subjects / Genres Pills */}
          {Array.isArray(book.categories) && book.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {book.categories.map((cat) => (
                <Link
                  key={cat}
                  to={`/user/explore?category=${encodeURIComponent(cat)}`}
                  className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#F7F8F2] border border-[#E4EAE6] text-[#143D30] hover:border-[#257A63] transition-colors"
                >
                  {cat}
                </Link>
              ))}
            </div>
          )}

          {/* Copyright & Licensing Details — Visible to Admin Only */}
          {isAdmin && (
            <div className="rounded-2xl border border-[#E4EAE6] bg-[#F7F8F2]/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setRightsExpanded((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#F7F8F2] transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#13261F]">
                  <ShieldCheck className="w-4 h-4 text-[#257A63]" />
                  <span>Copyright, License & Source Attribution</span>
                  <span className="text-[11px] font-normal text-[#5E6E68]">
                    ({book.license || book.accessType})
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-[#5E6E68] transition-transform ${rightsExpanded ? 'rotate-180' : ''}`} />
              </button>

              {rightsExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-[#E4EAE6] space-y-1.5 text-xs text-[#5E6E68]">
                  <p>
                    <strong className="text-[#13261F]">Status:</strong> {book.copyrightStatus || book.accessType}
                  </p>
                  {book.license && (
                    <p>
                      <strong className="text-[#13261F]">License:</strong>{' '}
                      {book.licenseUrl ? (
                        <a href={book.licenseUrl} target="_blank" rel="noreferrer" className="text-[#257A63] hover:underline font-medium">
                          {book.license}
                        </a>
                      ) : (
                        book.license
                      )}
                    </p>
                  )}
                  {Array.isArray(book.permittedTerritories) && book.permittedTerritories.length > 0 && (
                    <p>
                      <strong className="text-[#13261F]">Permitted Territories:</strong> {book.permittedTerritories.join(', ')}
                    </p>
                  )}
                  {book.sourceUrl && (
                    <p>
                      <strong className="text-[#13261F]">Original Source:</strong>{' '}
                      <a
                        href={book.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#257A63] hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <span>{book.sourceUrl}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </p>
                  )}
                  <p className="text-[10px] font-mono text-[#8A9892]">Catalog ID: {book.bookId}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* More Books by Same Author */}
      {authorBooks.length > 0 && (
        <SectionCarousel
          title={`More by ${book.author}`}
          subtitle="Other editions and works by this author in our collection"
          viewAllTo={`/user/explore?author=${encodeURIComponent(book.author)}`}
          itemCount={authorBooks.length}
        >
          {authorBooks.map((ab) => (
            <BookCard key={ab._id} book={ab} />
          ))}
        </SectionCarousel>
      )}

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <SectionCarousel
          title="Related Books"
          subtitle="Similar titles from our digital library"
          viewAllTo={`/user/explore?category=${encodeURIComponent(book.categoryName || 'all')}`}
          itemCount={relatedBooks.length}
        >
          {relatedBooks.map((rb) => (
            <BookCard key={rb._id} book={rb} />
          ))}
        </SectionCarousel>
      )}
    </PageTransition>
  );
};
