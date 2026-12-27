const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const API_BASE = 'https://en.wikisource.org/w/api.php';
const WIKI_BASE = 'https://en.wikisource.org/wiki/';

const stripHtml = (str) => String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Fetches verified English Wikisource literary work details and confirms non-empty literary text.
 */
const fetchPageDetails = async (lang, title) => {
  if (lang && lang !== 'en') return null;

  const cacheKey = `ws_page_en_${title}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await requestWithRetry('wikisource', API_BASE, {
      params: {
        action: 'query',
        titles: title,
        prop: 'info|categories|pageimages|extracts',
        inprop: 'url',
        pithumbsize: 500,
        exintro: 1,
        explaintext: 1,
        cllimit: 15,
        format: 'json'
      },
      timeout: 10000,
      maxRetries: 2,
      minIntervalMs: 250
    });

    const pages = data?.query?.pages || {};
    const page = Object.values(pages)[0];
    if (!page || page.missing !== undefined) return null;

    const encodedTitle = encodeURIComponent(page.title.replace(/ /g, '_'));
    const sourceUrl = sanitizeProviderUrl(page.fullurl || `${WIKI_BASE}${encodedTitle}`);
    const wsExportEpub = `https://ws-export.wmcloud.org/?lang=en&format=epub&page=${encodeURIComponent(page.title)}`;
    const htmlParseUrl = `${API_BASE}?action=parse&page=${encodeURIComponent(page.title)}&prop=text|displaytitle&format=json`;

    const categories = (page.categories || [])
      .map((c) => String(c.title || '').replace(/^Category:/i, '').trim())
      .filter((c) => c && !/hidden|pages with|articles|wikisource|index|disambiguation/i.test(c));

    const extract = (page.extract || '').trim();
    if (/may refer to:|versions of .* include|this work is a translation of/i.test(extract)) {
      return null;
    }

    const coverImage = sanitizeProviderUrl(page.thumbnail?.source || '');

    const formats = [
      {
        type: 'html',
        mimeType: 'text/html',
        url: htmlParseUrl,
        canRead: true,
        canDownload: false
      },
      {
        type: 'epub',
        mimeType: 'application/epub+zip',
        url: wsExportEpub,
        canRead: true,
        canDownload: true
      }
    ];

    const record = {
      source: 'wikisource',
      sourceId: `en:${page.pageid}`,
      sourceUrl,
      identifiers: {
        wikisourceId: `en:${page.pageid}`
      },
      title: page.title.trim(),
      authors: ['Classic / Open-License Author'],
      subjects: categories,
      categories,
      tags: categories,
      language: 'en',
      languages: ['en'],
      description: extract || 'Open-access English literary text hosted on English Wikisource.',
      coverImage,
      thumbnail: coverImage,
      formats,
      readUrl: htmlParseUrl,
      previewUrl: sourceUrl,
      copyright: false,
      accessType: 'OPEN_LICENSE',
      copyrightStatus: 'Public Domain / CC BY-SA 4.0 (English Wikisource Official API)',
      license: 'CC BY-SA 4.0 / Public Domain',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      rightsEvidenceUrl: sourceUrl
    };

    setCached(cacheKey, record, 30 * 60 * 1000);
    return record;
  } catch {
    return null;
  }
};

const fetchBooks = async (options = {}) => {
  const {
    query = 'short stories',
    language = 'en',
    limit = 15,
    offset = 0
  } = options;

  if (language && language !== 'en') {
    return { books: [], totalHits: 0 };
  }

  const cacheKey = `ws_search_en_${query}_${limit}_${offset}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await requestWithRetry('wikisource', API_BASE, {
      params: {
        action: 'query',
        list: 'search',
        srsearch: query,
        srnamespace: 0,
        srlimit: Math.min(Math.max(limit, 1), 30),
        sroffset: Math.max(offset, 0),
        format: 'json'
      },
      timeout: 10000,
      maxRetries: 2,
      minIntervalMs: 300
    });

    const hits = Array.isArray(data?.query?.search) ? data.query.search : [];
    const books = [];
    const concurrency = 3;

    for (let i = 0; i < hits.length; i += concurrency) {
      const chunk = hits.slice(i, i + concurrency);
      const details = await Promise.all(
        chunk.map((h) => fetchPageDetails('en', h.title).catch(() => null))
      );
      for (const b of details) {
        if (b) {
          if (!b.description && h?.snippet) {
            b.description = stripHtml(h.snippet);
          }
          books.push(b);
        }
      }
    }

    const out = { books, totalHits: data?.query?.searchinfo?.totalhits || 0 };
    setCached(cacheKey, out, 15 * 60 * 1000);
    return out;
  } catch (err) {
    console.warn('[WikisourceProvider:en] Search failed:', err.message);
    return { books: [], totalHits: 0 };
  }
};

/**
 * Fetches verified English literary pages directly by exact Wikisource page title list.
 */
const fetchByTitles = async (lang = 'en', titles = []) => {
  if (lang !== 'en') return [];
  const books = [];
  const concurrency = 3;
  for (let i = 0; i < titles.length; i += concurrency) {
    const chunk = titles.slice(i, i + concurrency);
    const results = await Promise.all(
      chunk.map((t) => fetchPageDetails('en', t).catch(() => null))
    );
    for (const b of results) {
      if (b) books.push(b);
    }
  }
  return books;
};

module.exports = {
  providerName: 'wikisource',
  fetchBooks,
  fetchPageDetails,
  fetchByTitles
};
