export const ACCESS_META = {
  PUBLIC_DOMAIN: {
    label: 'Public Domain',
    shortLabel: 'Free Read',
    badgeClass: 'bg-emerald-600/95 text-white',
    pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  OPEN_LICENSE: {
    label: 'Open License',
    shortLabel: 'Open Access',
    badgeClass: 'bg-[#257A63]/95 text-white',
    pillClass: 'bg-teal-50 text-teal-800 border-teal-200'
  },
  AUTHORIZED_FREE: {
    label: 'Authorized Free',
    shortLabel: 'Free Access',
    badgeClass: 'bg-[#143D30]/95 text-white',
    pillClass: 'bg-emerald-50 text-[#143D30] border-emerald-200'
  },
  PREVIEW_ONLY: {
    label: 'Preview Only',
    shortLabel: 'Preview',
    badgeClass: 'bg-amber-600/95 text-white',
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  BORROW_ONLY: {
    label: 'Borrow Only',
    shortLabel: 'Borrow',
    badgeClass: 'bg-indigo-600/95 text-white',
    pillClass: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  },
  RESTRICTED: {
    label: 'Restricted',
    shortLabel: 'Restricted',
    badgeClass: 'bg-slate-700/95 text-white',
    pillClass: 'bg-slate-100 text-slate-700 border-slate-200'
  }
};

export const FULL_ACCESS_TYPES = ['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'];

/**
 * Flags potentially misclassified public-domain records for separate backend review
 * without mutating or overriding backend authorization.
 */
export const isSuspiciousRightsClaim = (book) => {
  if (!book || book.accessType !== 'PUBLIC_DOMAIN') return false;
  const pubYear = Number(book.publicationYear) || 0;
  const deathYears = (book.authorDetails || [])
    .map((a) => Number(a.deathYear) || 0)
    .filter((y) => y > 0);
  const currentYear = new Date().getFullYear();

  if (deathYears.length > 0 && Math.max(...deathYears) > currentYear - 60) {
    return true;
  }
  if (pubYear > 1965 && deathYears.length === 0 && !/cc0|public\s*domain\s*mark/i.test(book.license || '')) {
    return true;
  }
  return false;
};

export const getLanguageLabel = (lang) => {
  if (!lang || lang.toLowerCase() === 'en') return 'EN';
  return lang.toUpperCase();
};
