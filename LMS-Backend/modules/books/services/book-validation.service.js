const axios = require('axios');

const TARGET_CATEGORIES = [
  'Love & Romance',
  'Heartbreak & Breakup',
  'Unrequited Love',
  'First Love',
  'Lost Love',
  'Second Chance Romance',
  'Long-Distance Relationships',
  'Emotional Fiction',
  'Tragic Romance',
  'Philosophical Fiction',
  'Psychological Fiction',
  'Loneliness & Isolation',
  'Friendship',
  'Family & Relationships',
  'Life Stories',
  'Self-Discovery Stories',
  'Healing & Hope',
  'Sacrifice & Humanity',
  'Meaningful Short Stories',
  'Classic Romantic Novels',
  'Contemporary Fiction',
  'Inspirational Fiction',
  'Coming-of-Age Stories',
  'Mystery & Thriller',
  'Adventure Fiction',
  'Fantasy Fiction'
];

const EXCLUDED_KEYWORDS = [
  'data science',
  'programming',
  'computer science',
  'software engineering',
  'artificial intelligence',
  'machine learning',
  'deep learning',
  'neural network',
  'algorithm',
  'data structures',
  'database management',
  'textbook',
  'textbooks',
  'engineering textbook',
  'mechanical engineering',
  'electrical engineering',
  'civil engineering',
  'chemical engineering',
  'academic research',
  'research paper',
  'dissertation',
  'thesis',
  'school textbook',
  'college textbook',
  'exam preparation',
  'examination preparation',
  'study guide',
  'workbook',
  'syllabus',
  'lecture notes',
  'technical documentation',
  'reference manual',
  'user manual',
  'javascript',
  'python programming',
  'java programming',
  'c++',
  'kubernetes',
  'docker',
  'calculus',
  'linear algebra',
  'quantum mechanics',
  'thermodynamics',
  'organic chemistry',
  'pharmacology',
  'anatomy textbook',
  'medical textbook',
  'accounting textbook',
  'dictionary of',
  'encyclopedia of',
  'industrial biography',
  'records of a family of engineers',
  'narrative structure in fiction and film',
  'stories to tell to children',
  'how to tell stories',
  'grammar of',
  'handwriting exercise',
  'bibliographic'
];

const BLOCKED_MODERN_TITLES = [
  'diary of a wimpy kid',
  'rich dad poor dad',
  'atomic habits',
  'the psychology of money',
  'it ends with us',
  'it starts with us',
  'rick riordan',
  'percy jackson',
  'harry potter',
  'the hunger games',
  'twilight',
  'dork diaries',
  'the subtle art of not giving',
  'think and grow rich',
  'colleen hoover',
  'story and discourse',
  'academe master baiter'
];

const SCI_FI_SIGNALS = [
  'science fiction',
  'sci-fi',
  'speculative fiction',
  'time travel',
  'dystopian',
  'h. g. wells',
  'wells, h. g.',
  'time machine',
  'invisible man',
  'island of doctor moreau'
];

const NON_ENGLISH_SCRIPT_RX = /[\u0B80-\u0BFF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0600-\u06FF\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;

const APPROVED_HOST_SUFFIXES = [
  'gutenberg.org',
  'gutendex.com',
  'standardebooks.org',
  'archive.org',
  'openlibrary.org',
  'books.google.com',
  'books.googleusercontent.com',
  'en.wikisource.org',
  'upload.wikimedia.org',
  'ws-export.wmcloud.org',
  'wikimedia.org'
];

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i
];

/**
 * Validates that a URL belongs to an approved English open-access book provider
 * and prevents SSRF against internal or unapproved hosts.
 */
const isApprovedProviderUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username || parsed.password) return false;

    const hostname = parsed.hostname.toLowerCase();
    if (PRIVATE_IP_PATTERNS.some((rx) => rx.test(hostname))) return false;

    return APPROVED_HOST_SUFFIXES.some(
      (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
};

/**
 * Upgrades known provider HTTP links to HTTPS safely.
 */
const sanitizeProviderUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!isApprovedProviderUrl(trimmed)) return '';
  if (trimmed.startsWith('http://')) {
    return 'https://' + trimmed.slice(7);
  }
  return trimmed;
};

/**
 * Strictly validates that a candidate book is an English-language edition.
 * Ambiguous/unknown or non-English candidates are rejected or held for review.
 */
const isEnglishOnlyCandidate = (candidate) => {
  const lang = String(candidate?.language || '').toLowerCase().trim();
  const langs = Array.isArray(candidate?.languages)
    ? candidate.languages.map((l) => String(l || '').toLowerCase().trim()).filter(Boolean)
    : [];

  if (!lang || lang === 'unknown' || lang === 'und' || lang === 'mul') {
    return { ok: false, ambiguous: true, reason: `Ambiguous or missing language (${lang || 'empty'})` };
  }

  if (lang !== 'en') {
    return { ok: false, ambiguous: false, reason: `Non-English language: ${lang}` };
  }

  if (langs.some((l) => l !== 'en')) {
    return { ok: false, ambiguous: false, reason: `Multilingual or non-English languages list: ${langs.join(',')}` };
  }

  const titleAndAuthor = `${candidate.title || ''} ${candidate.subtitle || ''} ${candidate.author || ''} ${(candidate.authors || []).join(' ')}`;
  if (NON_ENGLISH_SCRIPT_RX.test(titleAndAuthor)) {
    return { ok: false, ambiguous: false, reason: 'Non-English script detected in title or author' };
  }

  if (/\b(in tamil|tamil edition|tamil novel|bilingual edition)\b/i.test(titleAndAuthor)) {
    return { ok: false, ambiguous: false, reason: 'Non-English or bilingual edition rejected' };
  }

  return { ok: true, ambiguous: false, reason: '' };
};

/**
 * Checks whether a candidate book belongs to excluded academic, technical,
 * reference, or non-storytelling knowledge categories.
 */
const isExcludedAcademicOrTechnical = (candidate) => {
  const title = (candidate.title || '').toLowerCase();
  const subjects = (candidate.subjects || []).join(' ').toLowerCase();
  const categories = (candidate.categories || []).join(' ').toLowerCase();
  const description = (candidate.description || '').toLowerCase();
  const authors = (candidate.authors || [candidate.author || '']).join(' ').toLowerCase();

  const combined = `${title} ${subjects} ${categories} ${authors}`;
  const isSciFi = SCI_FI_SIGNALS.some((sig) => combined.includes(sig) || description.includes(sig));

  for (const blocked of BLOCKED_MODERN_TITLES) {
    if (combined.includes(blocked)) {
      return { excluded: true, reason: `Blocked copyrighted or off-scope title: ${blocked}` };
    }
  }

  for (const kw of EXCLUDED_KEYWORDS) {
    if (combined.includes(kw)) {
      if (isSciFi && (kw === 'engineering' || kw === 'science')) {
        continue;
      }
      return { excluded: true, reason: `Excluded academic/technical/non-storytelling keyword: ${kw}` };
    }
  }

  if (/\b(textbook|syllabus|exam prep|ncert|cbse|jee|neet|gate|upsc|tutorial|programming guide|dictionary|encyclopedia|grammar book|reference book)\b/i.test(combined)) {
    return { excluded: true, reason: 'Excluded textbook, dictionary, or exam preparation material' };
  }

  // Reject pure academic philosophy / logic / devotional commentary treatises when not fiction/narrative
  const isAcademicNonFiction = /\b(treatise on|critique of pure|principles of|elements of|lectures on|history of philosophy|manual of|guide to)\b/i.test(title);
  const hasStorySignals = /\b(fiction|novel|short stor|tales|fable|romance|love|heartbreak|tragedy|drama|story|narrative)\b/i.test(`${subjects} ${categories}`);
  if (isAcademicNonFiction && !hasStorySignals) {
    return { excluded: true, reason: 'Excluded non-storytelling academic treatise or manual' };
  }

  return { excluded: false, reason: '' };
};

/**
 * Evaluates territorial copyright compliance conservatively (requiring >70y global post-mortem,
 * pre-1929 verified publication, or genuine non-modern open license).
 */
const verifyCopyrightCompliance = (candidate) => {
  const currentYear = Math.max(2026, new Date().getFullYear());
  const now = new Date();
  const titleLower = (candidate.title || '').toLowerCase();
  const license = (candidate.license || '').trim();
  const licenseLower = license.toLowerCase();
  const licenseUrl = (candidate.licenseUrl || '').toLowerCase();
  const source = (candidate.source || '').toLowerCase();
  const authorDetails = Array.isArray(candidate.authorDetails) ? candidate.authorDetails : [];

  if (BLOCKED_MODERN_TITLES.some((b) => titleLower.includes(b))) {
    return {
      accessType: 'RESTRICTED',
      copyrightStatus: 'Blocked modern copyrighted title',
      permittedTerritories: [],
      isFree: false,
      isReadable: false,
      isDownloadable: false,
      rightsVerifiedAt: now
    };
  }

  if (candidate.accessType === 'PREVIEW_ONLY' || candidate.accessType === 'BORROW_ONLY' || candidate.accessType === 'RESTRICTED') {
    return {
      accessType: candidate.accessType,
      copyrightStatus: candidate.copyrightStatus || 'Rights-Restricted / Preview Only',
      permittedTerritories: [],
      isFree: candidate.accessType !== 'RESTRICTED',
      isReadable: false,
      isDownloadable: false,
      rightsVerifiedAt: now
    };
  }

  const isExplicitOpenLicense =
    /cc0|public\s*domain\s*mark|creativecommons\.org\/publicdomain\/zero|creativecommons\.org\/publicdomain\/mark|cc-by|cc by|creative commons attribution/i.test(
      `${licenseLower} ${licenseUrl}`
    );

  // Evaluate author death years first (global 70-year conservative rule covers IN 60y + EU/UK 70y + US)
  const deathYears = authorDetails
    .map((a) => (typeof a.deathYear === 'number' && a.deathYear > 0 ? a.deathYear : null))
    .filter((y) => y !== null);

  if (deathYears.length > 0 && deathYears.length === authorDetails.length) {
    const latestDeath = Math.max(...deathYears);
    const yearsSinceDeath = currentYear - latestDeath;

    if (yearsSinceDeath > 70) {
      return {
        accessType: 'PUBLIC_DOMAIN',
        copyrightStatus: `Verified Public Domain (Author died ${latestDeath}; >70 years post-mortem)`,
        permittedTerritories: ['IN', 'US', 'UK', 'EU', 'GLOBAL'],
        isFree: true,
        isReadable: true,
        isDownloadable: true,
        rightsVerifiedAt: now
      };
    }

    // Strictly prevent publishing works with authors deceased <= 70 years ago globally unless genuine CC-BY/CC0
    const isGenuineCC = /cc0|cc-by|cc by|creative commons attribution/i.test(`${licenseLower} ${licenseUrl}`);
    if (!isGenuineCC) {
      return {
        accessType: 'RESTRICTED',
        copyrightStatus: `Restricted for global public deployment (Author died ${latestDeath}; <70 years global threshold)`,
        permittedTerritories: [],
        isFree: false,
        isReadable: false,
        isDownloadable: false,
        rightsVerifiedAt: now
      };
    }
  }

  // Internet Archive requires explicit pre-1929 publication date OR verified author death >70y
  // to prevent user-uploaded copyrighted books from impersonating Public Domain.
  const pubYearMatch = String(candidate.publicationYear || candidate.publishedDate || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  const pubYear = pubYearMatch ? parseInt(pubYearMatch[1], 10) : null;

  if (source === 'internet_archive') {
    if (pubYear && pubYear <= 1928) {
      return {
        accessType: 'PUBLIC_DOMAIN',
        copyrightStatus: `Verified Internet Archive Pre-1929 Public Domain (${pubYear})`,
        permittedTerritories: ['IN', 'US', 'GLOBAL'],
        isFree: true,
        isReadable: true,
        isDownloadable: true,
        rightsVerifiedAt: now
      };
    }
    return {
      accessType: 'RESTRICTED',
      copyrightStatus: pubYear
        ? `Internet Archive upload (${pubYear}) lacks pre-1929 PD or author >70y verification`
        : 'Internet Archive upload lacks verified publication year or author death year',
      permittedTerritories: [],
      isFree: false,
      isReadable: false,
      isDownloadable: false,
      rightsVerifiedAt: now
    };
  }

  if (isExplicitOpenLicense) {
    const isOpenLic = /cc-by|cc by|attribution/i.test(`${licenseLower} ${licenseUrl}`);
    return {
      accessType: isOpenLic ? 'OPEN_LICENSE' : 'PUBLIC_DOMAIN',
      copyrightStatus: license || 'Verified Open License / Public Domain Dedication',
      permittedTerritories: ['IN', 'US', 'UK', 'EU', 'GLOBAL'],
      isFree: true,
      isReadable: true,
      isDownloadable: true,
      rightsVerifiedAt: now
    };
  }

  if (candidate.accessType === 'PUBLIC_DOMAIN' && candidate.copyright === false) {
    if (pubYear && pubYear <= 1928) {
      return {
        accessType: 'PUBLIC_DOMAIN',
        copyrightStatus: `Verified Public Domain (Published ${pubYear})`,
        permittedTerritories: ['IN', 'US', 'GLOBAL'],
        isFree: true,
        isReadable: true,
        isDownloadable: true,
        rightsVerifiedAt: now
      };
    }
    // Gutenberg catalog entries with copyright=false (and no post-1955 death)
    if (source === 'gutenberg' || source === 'gutendex' || source === 'standard_ebooks') {
      return {
        accessType: 'PUBLIC_DOMAIN',
        copyrightStatus: candidate.copyrightStatus || 'Verified Public Domain via official catalog',
        permittedTerritories: candidate.permittedTerritories && candidate.permittedTerritories.length > 0
          ? candidate.permittedTerritories
          : ['IN', 'US', 'GLOBAL'],
        isFree: true,
        isReadable: true,
        isDownloadable: true,
        rightsVerifiedAt: now
      };
    }
  }

  if (candidate.accessType === 'AUTHORIZED_FREE') {
    return {
      accessType: 'AUTHORIZED_FREE',
      copyrightStatus: candidate.copyrightStatus || 'Authorized Free Edition by Provider',
      permittedTerritories: candidate.permittedTerritories || ['IN', 'US', 'GLOBAL'],
      isFree: true,
      isReadable: Boolean(candidate.readUrl || (candidate.formats || []).some((f) => f.canRead)),
      isDownloadable: Boolean((candidate.formats || []).some((f) => f.canDownload)),
      rightsVerifiedAt: now
    };
  }

  return {
    accessType: candidate.accessType || 'UNKNOWN',
    copyrightStatus: candidate.copyrightStatus || 'Unverified Rights',
    permittedTerritories: [],
    isFree: false,
    isReadable: false,
    isDownloadable: false,
    rightsVerifiedAt: now
  };
};

/**
 * Verifies a URL is reachable via HTTP HEAD (with small GET Range fallback).
 */
const verifyRemoteUrl = async (url, timeout = 8000) => {
  if (!isApprovedProviderUrl(url)) {
    return { ok: false, status: 400, reason: 'Unapproved provider URL' };
  }
  const headers = { 'User-Agent': 'AthenaeumLMS/2.0 (OpenAccessDigitalLibrary; contact: admin@library.com)' };
  try {
    const res = await axios.head(url, { timeout, maxRedirects: 5, headers });
    return {
      ok: res.status >= 200 && res.status < 400,
      status: res.status,
      contentType: res.headers['content-type'] || '',
      contentLength: parseInt(res.headers['content-length'] || '0', 10) || 0
    };
  } catch (err) {
    const status = err.response ? err.response.status : null;
    if (status === 405 || status === 403) {
      try {
        const res = await axios.get(url, {
          timeout,
          maxRedirects: 5,
          headers: { ...headers, Range: 'bytes=0-1023' },
          responseType: 'arraybuffer'
        });
        return {
          ok: res.status >= 200 && res.status < 400,
          status: res.status,
          contentType: res.headers['content-type'] || '',
          contentLength: parseInt(res.headers['content-length'] || '0', 10) || 0
        };
      } catch (e2) {
        return { ok: false, status: e2.response?.status || 0, reason: e2.message };
      }
    }
    return { ok: false, status: status || 0, reason: err.message };
  }
};

/**
 * Validates normalized English storytelling book metadata, language, rights & formats.
 */
const validateBookCandidate = (candidate) => {
  if (!candidate || !candidate.title || !candidate.title.trim()) {
    return { valid: false, reason: 'Missing title' };
  }

  const langCheck = isEnglishOnlyCandidate(candidate);
  if (!langCheck.ok) {
    return {
      valid: false,
      holdForReview: langCheck.ambiguous,
      reason: langCheck.reason
    };
  }

  const academicCheck = isExcludedAcademicOrTechnical(candidate);
  if (academicCheck.excluded) {
    return { valid: false, reason: academicCheck.reason };
  }

  const formats = Array.isArray(candidate.formats) ? candidate.formats : [];
  const validFormats = formats.filter((f) => f && f.url && isApprovedProviderUrl(f.url));

  const rights = verifyCopyrightCompliance({ ...candidate, formats: validFormats });
  const hasReadableUrl = Boolean(candidate.readUrl && isApprovedProviderUrl(candidate.readUrl));
  const hasReadableFormat = validFormats.some((f) => f.canRead);

  if (
    ['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'].includes(rights.accessType) &&
    !hasReadableUrl &&
    !hasReadableFormat
  ) {
    return { valid: false, reason: 'No verified readable or downloadable format URL' };
  }

  if (!['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'].includes(rights.accessType)) {
    return { valid: false, reason: rights.copyrightStatus || `Unsupported access type: ${rights.accessType}` };
  }

  return {
    valid: true,
    rights,
    validFormats
  };
};

module.exports = {
  TARGET_CATEGORIES,
  EXCLUDED_KEYWORDS,
  BLOCKED_MODERN_TITLES,
  APPROVED_HOST_SUFFIXES,
  isApprovedProviderUrl,
  sanitizeProviderUrl,
  isEnglishOnlyCandidate,
  isExcludedAcademicOrTechnical,
  verifyCopyrightCompliance,
  verifyRemoteUrl,
  validateBookCandidate
};
