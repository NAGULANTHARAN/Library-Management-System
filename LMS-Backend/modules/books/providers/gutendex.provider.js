const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const BASE_URL = 'https://gutendex.com/books/';

const normalizeGutendexBook = (item) => {
  if (!item || !item.id || !item.title) return null;

  const formatsMap = item.formats || {};
  const formats = [];

  const epubUrl = sanitizeProviderUrl(formatsMap['application/epub+zip']);
  const htmlUrl = sanitizeProviderUrl(
    formatsMap['text/html; charset=utf-8'] ||
    formatsMap['text/html'] ||
    formatsMap['text/html; charset=iso-8859-1']
  );
  const txtUrl = sanitizeProviderUrl(
    formatsMap['text/plain; charset=utf-8'] ||
    formatsMap['text/plain; charset=us-ascii'] ||
    formatsMap['text/plain']
  );
  const coverImage = sanitizeProviderUrl(formatsMap['image/jpeg']);

  if (epubUrl) {
    formats.push({
      type: 'epub',
      mimeType: 'application/epub+zip',
      url: epubUrl,
      canRead: true,
      canDownload: true
    });
  }
  if (htmlUrl) {
    formats.push({
      type: 'html',
      mimeType: 'text/html',
      url: htmlUrl,
      canRead: true,
      canDownload: false
    });
  }
  if (txtUrl) {
    formats.push({
      type: 'txt',
      mimeType: 'text/plain',
      url: txtUrl,
      canRead: true,
      canDownload: true
    });
  }

  const authorsList = Array.isArray(item.authors) && item.authors.length > 0
    ? item.authors
    : [{ name: 'Unknown Author', birth_year: null, death_year: null }];

  const authorDetails = authorsList.map((a) => ({
    name: a.name || 'Unknown Author',
    birthYear: typeof a.birth_year === 'number' ? a.birth_year : null,
    deathYear: typeof a.death_year === 'number' ? a.death_year : null
  }));

  const sourceUrl = `https://www.gutenberg.org/ebooks/${item.id}`;
  const isCopyrightFalse = item.copyright === false;

  const rawLanguages = Array.isArray(item.languages) ? item.languages.map((l) => String(l).toLowerCase().trim()).filter(Boolean) : [];
  if (rawLanguages.length === 0 || rawLanguages.some((l) => l !== 'en')) {
    return null;
  }

  return {
    source: 'gutendex',
    sourceId: String(item.id),
    sourceUrl,
    identifiers: {
      gutenbergId: String(item.id)
    },
    title: item.title.trim(),
    authors: authorDetails.map((a) => a.name),
    authorDetails,
    subjects: Array.isArray(item.subjects) ? item.subjects : [],
    categories: Array.isArray(item.bookshelves) ? item.bookshelves : [],
    tags: Array.isArray(item.bookshelves) ? item.bookshelves : [],
    languages: ['en'],
    language: 'en',
    description: Array.isArray(item.summaries) && item.summaries.length > 0 ? item.summaries.join('\n\n') : '',
    coverImage,
    thumbnail: coverImage,
    formats,
    readUrl: epubUrl || htmlUrl || txtUrl || sourceUrl,
    previewUrl: sourceUrl,
    copyright: isCopyrightFalse,
    accessType: isCopyrightFalse ? 'PUBLIC_DOMAIN' : 'UNKNOWN',
    copyrightStatus: isCopyrightFalse ? 'Public Domain (Gutendex verified copyright=false)' : 'Copyright Status Requires Review',
    license: isCopyrightFalse ? 'Public Domain' : '',
    rightsEvidenceUrl: sourceUrl,
    sourceDownloadCount: Number(item.download_count) || 0
  };
};

/**
 * Fetches books from Gutendex API with support for `next` URL pagination.
 */
const fetchBooks = async (options = {}) => {
  const {
    topic,
    search,
    languages = 'en',
    copyright = 'false',
    pageUrl,
    maxPages = 2,
    timeout = 9000
  } = options;

  const cacheKey = `gutendex_${pageUrl || `${topic}_${search}_${languages}_${copyright}_${maxPages}`}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const collected = [];
  let nextUrl = pageUrl || BASE_URL;
  let params = pageUrl
    ? undefined
    : {
        ...(topic ? { topic } : {}),
        ...(search ? { search } : {}),
        ...(languages ? { languages } : {}),
        ...(copyright !== undefined ? { copyright } : {})
      };

  let pagesFetched = 0;

  while (nextUrl && pagesFetched < maxPages) {
    const data = await requestWithRetry('gutendex', nextUrl, {
      params,
      timeout,
      maxRetries: 1,
      minIntervalMs: 300
    });
    params = undefined; // `next` URL already includes query parameters
    pagesFetched++;

    const results = Array.isArray(data?.results) ? data.results : [];
    for (const item of results) {
      const normalized = normalizeGutendexBook(item);
      if (normalized) collected.push(normalized);
    }

    nextUrl = data?.next || null;
  }

  const output = { books: collected, nextUrl };
  setCached(cacheKey, output, 15 * 60 * 1000);
  return output;
};

module.exports = {
  providerName: 'gutendex',
  fetchBooks,
  normalizeGutendexBook
};
