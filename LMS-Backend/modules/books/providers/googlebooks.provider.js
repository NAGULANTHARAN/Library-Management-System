const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { normalizeIsbn } = require('../../../utils/isbnDeduplication');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';

const normalizeGoogleVolume = (volume) => {
  if (!volume || !volume.volumeInfo || !volume.volumeInfo.title) return null;

  const info = volume.volumeInfo;
  const access = volume.accessInfo || {};
  const sale = volume.saleInfo || {};

  let isbn10 = '';
  let isbn13 = '';
  const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
  for (const id of identifiers) {
    if (id.type === 'ISBN_13') isbn13 = normalizeIsbn(id.identifier).isbn13 || id.identifier;
    if (id.type === 'ISBN_10') isbn10 = normalizeIsbn(id.identifier).isbn10 || id.identifier;
  }

  const coverImage = sanitizeProviderUrl(
    info.imageLinks?.large ||
    info.imageLinks?.medium ||
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    ''
  );
  const thumbnail = sanitizeProviderUrl(info.imageLinks?.thumbnail || coverImage);

  const formats = [];
  const isPublicDomain = access.publicDomain === true;
  const viewability = access.viewability || 'NO_PAGES';

  // Only treat download links as downloadable when publicDomain is explicitly true
  if (isPublicDomain && access.epub?.isAvailable && access.epub?.downloadLink) {
    const epubUrl = sanitizeProviderUrl(access.epub.downloadLink);
    if (epubUrl) {
      formats.push({
        type: 'epub',
        mimeType: 'application/epub+zip',
        url: epubUrl,
        canRead: true,
        canDownload: true
      });
    }
  }
  if (isPublicDomain && access.pdf?.isAvailable && access.pdf?.downloadLink) {
    const pdfUrl = sanitizeProviderUrl(access.pdf.downloadLink);
    if (pdfUrl) {
      formats.push({
        type: 'pdf',
        mimeType: 'application/pdf',
        url: pdfUrl,
        canRead: true,
        canDownload: true
      });
    }
  }

  const webReaderLink = sanitizeProviderUrl(access.webReaderLink);
  const previewLink = sanitizeProviderUrl(info.previewLink);
  const sourceUrl = sanitizeProviderUrl(info.infoLink || previewLink);

  let accessType = 'PREVIEW_ONLY';
  let copyrightStatus = 'Google Books Preview / Metadata Only';

  if (isPublicDomain && (formats.length > 0 || viewability === 'ALL_PAGES')) {
    accessType = 'PUBLIC_DOMAIN';
    copyrightStatus = 'Google Books Verified Public Domain';
  } else if (viewability === 'ALL_PAGES' && sale.saleability === 'FREE') {
    accessType = 'AUTHORIZED_FREE';
    copyrightStatus = 'Google Books Free Full View (Read via Authorized Web Reader)';
  } else if (viewability === 'NO_PAGES') {
    accessType = 'RESTRICTED';
    copyrightStatus = 'Google Books Metadata Only (No Preview)';
  }

  return {
    source: 'google_books',
    sourceId: volume.id,
    sourceUrl,
    identifiers: {
      googleBooksId: volume.id
    },
    title: info.title.trim(),
    subtitle: (info.subtitle || '').trim(),
    authors: Array.isArray(info.authors) && info.authors.length > 0 ? info.authors : ['Unknown Author'],
    publisher: info.publisher || '',
    publishedDate: info.publishedDate || '',
    description: info.description || '',
    isbn10,
    isbn13,
    isbn: isbn13 || isbn10 || '',
    pageCount: info.pageCount || 0,
    subjects: Array.isArray(info.categories) ? info.categories : [],
    categories: Array.isArray(info.categories) ? info.categories : [],
    language: info.language ? String(info.language).toLowerCase() : 'unknown',
    languages: [info.language ? String(info.language).toLowerCase() : 'unknown'],
    coverImage,
    thumbnail,
    formats,
    readUrl: (accessType === 'PUBLIC_DOMAIN' || accessType === 'AUTHORIZED_FREE') ? (webReaderLink || previewLink) : '',
    previewUrl: previewLink || webReaderLink || sourceUrl,
    copyright: !isPublicDomain,
    accessType,
    copyrightStatus,
    rightsEvidenceUrl: sourceUrl,
    averageRating: info.averageRating || 0
  };
};

const fetchBooks = async (options = {}) => {
  const {
    query = 'subject:fiction',
    filter = 'free-ebooks',
    maxResults = 40,
    startIndex = 0,
    langRestrict = 'en'
  } = options;

  const enforcedLang = langRestrict === 'en' ? 'en' : 'en';
  const cacheKey = `gb_${query}_${filter}_${maxResults}_${startIndex}_${enforcedLang}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const apiKey = (process.env.GOOGLE_BOOKS_API_KEY || '').trim();
    const data = await requestWithRetry('googlebooks', BASE_URL, {
      params: {
        q: query,
        ...(filter ? { filter } : {}),
        maxResults: Math.min(Math.max(maxResults, 1), 40),
        startIndex: Math.max(startIndex, 0),
        langRestrict: enforcedLang,
        ...(apiKey ? { key: apiKey } : {})
      },
      timeout: 10000,
      maxRetries: 1,
      minIntervalMs: 500
    });

    const items = Array.isArray(data?.items) ? data.items : [];
    const books = items.map(normalizeGoogleVolume).filter(Boolean);
    const out = { books, totalItems: data?.totalItems || 0 };
    setCached(cacheKey, out, 15 * 60 * 1000);
    return out;
  } catch (err) {
    console.warn('[GoogleBooksProvider] Request unavailable/rate-limited:', err.response?.status || err.message);
    return { books: [], totalItems: 0 };
  }
};

module.exports = {
  providerName: 'google_books',
  fetchBooks,
  normalizeGoogleVolume
};
