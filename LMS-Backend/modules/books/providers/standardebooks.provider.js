const { XMLParser } = require('fast-xml-parser');
const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const ATOM_NEW_RELEASES_URL = 'https://standardebooks.org/feeds/atom/new-releases';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_'
});

const stripHtml = (str) => String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const normalizeEntry = (entry) => {
  if (!entry || !entry.title || !entry.id) return null;

  const entryIdUrl = String(entry.id).trim();
  const slugId = entryIdUrl.replace('https://standardebooks.org/ebooks/', '');

  const authorRaw = Array.isArray(entry.author) ? entry.author : (entry.author ? [entry.author] : []);
  const authors = authorRaw.map((a) => (typeof a === 'string' ? a : a.name)).filter(Boolean);

  const cats = Array.isArray(entry.category) ? entry.category : (entry.category ? [entry.category] : []);
  const subjects = cats.map((c) => c['@_term']).filter(Boolean);

  const links = Array.isArray(entry.link) ? entry.link : (entry.link ? [entry.link] : []);
  const formats = [];
  let sourceUrl = sanitizeProviderUrl(entryIdUrl);

  for (const link of links) {
    const rel = link['@_rel'] || '';
    const type = link['@_type'] || '';
    const titleAttr = (link['@_title'] || '').toLowerCase();
    const href = sanitizeProviderUrl(link['@_href'] || '');
    const length = parseInt(link['@_length'] || '0', 10) || 0;
    if (!href) continue;

    if (rel === 'alternate') {
      sourceUrl = href;
    } else if (rel === 'enclosure' && type === 'application/epub+zip' && titleAttr.includes('compatible')) {
      formats.push({
        type: 'epub',
        mimeType: 'application/epub+zip',
        url: href,
        fileSize: length,
        canRead: true,
        canDownload: true
      });
    } else if (rel === 'enclosure' && type === 'application/xhtml+xml') {
      formats.push({
        type: 'html',
        mimeType: 'application/xhtml+xml',
        url: href,
        fileSize: length,
        canRead: true,
        canDownload: false
      });
    }
  }

  const thumbUrl = sanitizeProviderUrl(entry['media:thumbnail']?.['@_url'] || '');
  const rightsText = typeof entry.rights === 'string' ? entry.rights : (entry.rights?.['#text'] || '');
  const summaryText = typeof entry.summary === 'string' ? entry.summary : (entry.summary?.['#text'] || '');
  const contentText = typeof entry.content === 'string' ? entry.content : (entry.content?.['#text'] || '');
  const description = stripHtml(summaryText || contentText);

  const epubFormat = formats.find((f) => f.type === 'epub');
  const htmlFormat = formats.find((f) => f.type === 'html');

  return {
    source: 'standard_ebooks',
    sourceId: slugId,
    sourceUrl,
    identifiers: {
      standardEbooksId: slugId
    },
    title: String(entry.title).trim(),
    authors: authors.length > 0 ? authors : ['Unknown Author'],
    subjects,
    categories: subjects,
    tags: subjects,
    language: 'en',
    languages: ['en'],
    description,
    coverImage: thumbUrl,
    thumbnail: thumbUrl,
    formats,
    readUrl: (epubFormat && epubFormat.url) || (htmlFormat && htmlFormat.url) || sourceUrl,
    previewUrl: sourceUrl,
    copyright: false,
    accessType: 'PUBLIC_DOMAIN',
    copyrightStatus: rightsText || 'US Public Domain; Standard Ebooks formatting released under CC0 1.0',
    license: 'CC0 1.0 / Public Domain',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    rightsEvidenceUrl: sourceUrl,
    permittedTerritories: ['US']
  };
};

/**
 * Fetches publicly accessible Standard Ebooks Atom feed.
 * Note: Standard Ebooks OPDS feeds require Patron authentication (HTTP 401),
 * so only the public Atom feed is consumed.
 */
const fetchBooks = async (options = {}) => {
  const { query = '' } = options;
  const cacheKey = 'se_atom_new_releases';
  let entries = getCached(cacheKey);

  if (!entries) {
    try {
      const xml = await requestWithRetry('standardebooks', ATOM_NEW_RELEASES_URL, {
        responseType: 'text',
        timeout: 12000,
        maxRetries: 2,
        minIntervalMs: 500
      });
      const parsed = xmlParser.parse(xml);
      const rawEntries = parsed?.feed?.entry;
      const list = Array.isArray(rawEntries) ? rawEntries : (rawEntries ? [rawEntries] : []);
      entries = list.map(normalizeEntry).filter(Boolean);
      setCached(cacheKey, entries, 30 * 60 * 1000);
    } catch (err) {
      console.warn('[StandardEbooksProvider] Feed unavailable:', err.response?.status || err.message);
      return { books: [] };
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? entries.filter((b) =>
        `${b.title} ${b.authors.join(' ')} ${b.subjects.join(' ')}`.toLowerCase().includes(q)
      )
    : entries;

  return { books: filtered };
};

module.exports = {
  providerName: 'standard_ebooks',
  fetchBooks
};
