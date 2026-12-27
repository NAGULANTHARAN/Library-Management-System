import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, X, ShieldCheck } from 'lucide-react';
import { ACCESS_META } from '../../utils/accessHelpers';

export const PublicBookPreviewModal = ({ book, onClose, isAuthenticated, userRole }) => {
  if (!book) return null;

  const accessInfo = ACCESS_META[book.accessType] || {
    label: 'Catalog Title',
    pillClass: 'bg-[#F3F6F4] text-[#143D30] border-[#DDE6E0]'
  };
  const authorName =
    book.author || (Array.isArray(book.authors) && book.authors.join(', ')) || 'Unknown Author';
  const categoryName = book.categoryName || book.category?.name || 'Literature';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#13261F]/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-book-preview-title"
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl border border-[#E4EAE6] shadow-[0_24px_64px_-20px_rgba(19,38,31,0.28)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EEF2EF]">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#257A63]">
            Book Preview
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5E6E68] hover:bg-[#F4F6F5] hover:text-[#13261F] transition-colors"
            aria-label="Close book preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7 flex flex-col sm:flex-row gap-6">
          <div className="w-32 sm:w-36 aspect-[2/3] rounded-2xl overflow-hidden bg-[#F4F6F5] border border-[#E4EAE6] flex-shrink-0 mx-auto sm:mx-0">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-[#6B7A74]">
                <BookOpen className="w-7 h-7 mb-2 opacity-60" />
                <span className="font-editorial text-xs font-semibold line-clamp-3">
                  {book.title}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#F4F7F5] border border-[#E4EAE6] text-[11px] font-semibold text-[#143D30]">
                {categoryName}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${accessInfo.pillClass}`}
              >
                {accessInfo.label}
              </span>
            </div>

            <div>
              <h3
                id="public-book-preview-title"
                className="font-editorial text-xl font-bold text-[#13261F] leading-snug"
              >
                {book.title}
              </h3>
              <p className="text-xs font-medium text-[#5E6E68] mt-1">
                By {authorName}
                {book.publicationYear ? ` · ${book.publicationYear}` : ''}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-[#4A5B54] leading-relaxed line-clamp-4">
              {book.description ||
                'Sign in to Readsify to view full edition details and read eligible digital formats online.'}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {isAuthenticated ? (
                <Link
                  to={userRole === 'admin' ? '/admin/books' : `/user/books/${book._id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors"
                >
                  <span>{userRole === 'admin' ? 'Open in Catalog' : 'Open Book Details'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#143D30] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors"
                  >
                    <span>Sign In to Read</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#F7F9F8] text-[#13261F] border border-[#DCE3DF] text-xs font-semibold transition-colors"
                  >
                    <span>Create Account</span>
                  </Link>
                </>
              )}
            </div>

            <p className="text-[11px] text-[#788781] inline-flex items-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#257A63] flex-shrink-0" />
              <span>Available to read based on verified public-domain or authorized licensing status.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
