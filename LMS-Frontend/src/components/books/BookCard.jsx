import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Heart,
  Download,
  BookOpenCheck,
  ChevronDown,
  ArrowUpRight,
  AlertTriangle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  ACCESS_META,
  FULL_ACCESS_TYPES,
  getLanguageLabel,
  isSuspiciousRightsClaim
} from '../../utils/accessHelpers';

export const BookCard = ({
  book,
  variant = 'grid',
  onWishlistToggle,
  isWishlisted = false,
  showBorrowAction = false,
  onBorrow
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [dlMenuOpen, setDlMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!dlMenuOpen) return;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setDlMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [dlMenuOpen]);

  const isAvailable = book.availableCopies > 0;
  const isExternal = Boolean(book.isExternal);
  const canReadOnline = !isExternal && book.isReadable && FULL_ACCESS_TYPES.includes(book.accessType);
  const downloadableFormats = !isExternal && book.isDownloadable && Array.isArray(book.formats)
    ? book.formats.filter((f) => f.canDownload)
    : [];
  const canDownload = downloadableFormats.length > 0;
  const suspiciousRights = isSuspiciousRightsClaim(book);
  const accessInfo = ACCESS_META[book.accessType];
  const baseUrl = api.defaults.baseURL || 'http://localhost:5000/api';
  const detailsPath = book._id
    ? `/user/books/${book._id}`
    : `/user/external-books/${book.source || 'open_library'}/${book.externalId}`;
  const langLabel = getLanguageLabel(book.language);
  const authorText = book.author || (Array.isArray(book.authors) && book.authors.join(', ')) || 'Unknown Author';

  const renderDownloadControl = (compact = false) => {
    if (!canDownload) return null;
    const primaryFmt = downloadableFormats.find((f) => f.type === 'epub') || downloadableFormats[0];

    // Normal users get a clean download button without format metadata clutter; Admin retains full format dropdown
    if (!isAdmin || downloadableFormats.length === 1) {
      return (
        <a
          href={`${baseUrl}/books/${book._id}/download?format=${primaryFmt.type}`}
          className={`inline-flex items-center justify-center gap-1 rounded-xl border border-[#E4EAE6] bg-[#F7F8F2] hover:bg-[#E4EAE6]/60 text-[#13261F] text-[11px] font-semibold transition-colors ${
            compact ? 'px-2.5 py-2' : 'px-3 py-2'
          }`}
          title="Download eBook"
        >
          <Download className="w-3.5 h-3.5 text-[#257A63]" />
          {isAdmin ? <span className="uppercase">{primaryFmt.type}</span> : (!compact && <span>Download</span>)}
        </a>
      );
    }

    return (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setDlMenuOpen((v) => !v)}
          className={`inline-flex items-center justify-center gap-1 rounded-xl border border-[#E4EAE6] bg-[#F7F8F2] hover:bg-[#E4EAE6]/60 text-[#13261F] text-[11px] font-semibold transition-colors ${
            compact ? 'px-2.5 py-2' : 'px-3 py-2'
          }`}
          title="Download eBook format"
        >
          <Download className="w-3.5 h-3.5 text-[#257A63]" />
          {!compact && <span>Download</span>}
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>

        {dlMenuOpen && (
          <div className="absolute right-0 bottom-full mb-1.5 w-36 bg-white rounded-2xl shadow-elevated border border-[#E4EAE6] py-1.5 z-30">
            {downloadableFormats.map((fmt) => (
              <a
                key={fmt.type}
                href={`${baseUrl}/books/${book._id}/download?format=${fmt.type}`}
                onClick={() => setDlMenuOpen(false)}
                className="flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-[#13261F] hover:bg-[#F7F8F2]"
              >
                <span className="uppercase">{fmt.type}</span>
                <Download className="w-3 h-3 text-[#257A63]" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (variant === 'list') {
    return (
      <div className="bg-white rounded-3xl border border-[#E4EAE6] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 hover:shadow-elevated transition-all duration-200 group">
        <Link
          to={detailsPath}
          className="w-24 sm:w-28 aspect-[2/3] rounded-2xl overflow-hidden bg-[#F7F8F2] border border-[#E4EAE6] flex-shrink-0 shadow-cover self-start"
        >
          {book.coverImage || book.thumbnail ? (
            <img
              src={book.coverImage || book.thumbnail}
              alt={book.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-gradient-to-br from-[#143D30]/10 to-[#257A63]/10 text-[#143D30]">
              <BookOpen className="w-6 h-6 opacity-50 mb-1" />
              <span className="text-[10px] font-bold line-clamp-2">{book.title}</span>
            </div>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              {isAdmin && accessInfo && (
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${accessInfo.pillClass}`}>
                  {accessInfo.label}
                </span>
              )}
              {book.categoryName && (
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F8F2] text-[#13261F] border border-[#E4EAE6]">
                  {book.categoryName}
                </span>
              )}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5A93B]/20 text-[#13261F]">
                {langLabel}
              </span>
              {isAdmin && suspiciousRights && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Rights Review
                </span>
              )}
            </div>

            <Link to={detailsPath}>
              <h3 className="font-editorial text-lg font-bold text-[#13261F] group-hover:text-[#257A63] transition-colors line-clamp-1">
                {book.title}
              </h3>
            </Link>
            <p className="text-xs text-[#5E6E68] font-medium mt-0.5">{authorText}</p>
            {book.description && (
              <p className="text-xs text-[#5E6E68] mt-2 line-clamp-2 leading-relaxed">{book.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4EAE6]/80">
            <div className="flex flex-wrap items-center gap-2">
              {canReadOnline && (
                <Link to={`/user/books/${book._id}/read`} className="btn-primary py-2 px-3.5 text-[11px]">
                  <BookOpenCheck className="w-3.5 h-3.5 text-[#E5A93B]" />
                  <span>Read Online</span>
                </Link>
              )}
              {renderDownloadControl(false)}
              <Link to={detailsPath} className="btn-secondary py-2 px-3 text-[11px]">
                <span>Details</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              {onWishlistToggle && book._id && (
                <button
                  onClick={() => onWishlistToggle(book._id)}
                  aria-label="Toggle wishlist"
                  className="p-2 rounded-xl border border-[#E4EAE6] hover:bg-[#F7F8F2] text-[#5E6E68] hover:text-red-500 transition-colors"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#E4EAE6] p-3.5 flex flex-col justify-between hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200 group h-full">
      <div>
        {/* Cover Presentation */}
        <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#F7F8F2] mb-3 border border-[#E4EAE6]/70">
          <Link to={detailsPath} className="block w-full h-full">
            {book.coverImage || book.thumbnail ? (
              <img
                src={book.coverImage || book.thumbnail}
                alt={book.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}

            <div
              className="w-full h-full flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#143D30]/10 via-[#F7F8F2] to-[#E5A93B]/15 text-[#143D30]"
              style={{ display: book.coverImage || book.thumbnail ? 'none' : 'flex' }}
            >
              <BookOpen className="w-7 h-7 mb-2 opacity-50" />
              <p className="font-editorial text-xs font-bold line-clamp-3 leading-snug">{book.title}</p>
              <p className="text-[10px] text-[#5E6E68] mt-1 line-clamp-1">{authorText}</p>
            </div>
          </Link>

          {/* Minimal Top Overlay Badges */}
          <div className="absolute top-2 left-2 right-10 flex flex-wrap gap-1 pointer-events-none">
            {isExternal ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#13261F]/80 text-white backdrop-blur-sm">
                Discovery
              </span>
            ) : isAdmin && accessInfo ? (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm ${accessInfo.badgeClass}`}>
                {accessInfo.shortLabel}
              </span>
            ) : book.totalCopies > 0 ? (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm ${
                  isAvailable ? 'bg-emerald-600/90 text-white' : 'bg-red-600/90 text-white'
                }`}
              >
                {isAvailable ? `${book.availableCopies} Avail` : 'Out'}
              </span>
            ) : null}
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-[#13261F] shadow-sm">
              {langLabel}
            </span>
          </div>

          {onWishlistToggle && book._id && (
            <button
              onClick={() => onWishlistToggle(book._id)}
              aria-label="Toggle wishlist"
              className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 hover:bg-white text-[#5E6E68] hover:text-red-500 transition-colors shadow-sm backdrop-blur-sm"
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          )}
        </div>

        {/* Metadata */}
        <div className="px-0.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-[#257A63] truncate">
              {book.categoryName || 'Literature'}
            </span>
            {book.publicationYear && (
              <span className="text-[10px] text-[#5E6E68] font-mono flex-shrink-0">{book.publicationYear}</span>
            )}
          </div>

          <Link to={detailsPath} className="block">
            <h3
              className="font-semibold text-sm text-[#13261F] line-clamp-1 group-hover:text-[#257A63] transition-colors"
              title={book.title}
            >
              {book.title}
            </h3>
          </Link>

          <p className="text-xs text-[#5E6E68] line-clamp-1" title={authorText}>
            {authorText}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 mt-3 border-t border-[#E4EAE6]/80 space-y-2">
        {canReadOnline && (
          <div className="flex items-center gap-1.5">
            <Link
              to={`/user/books/${book._id}/read`}
              className="flex-1 py-2 px-2.5 bg-[#143D30] hover:bg-[#0D2B22] text-white rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
            >
              <BookOpenCheck className="w-3.5 h-3.5 text-[#E5A93B]" />
              <span>Read</span>
            </Link>
            {renderDownloadControl(true)}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <Link
            to={detailsPath}
            className="text-[11px] font-semibold text-[#5E6E68] hover:text-[#143D30] flex items-center gap-1 transition-colors"
          >
            <span>View Details</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};
