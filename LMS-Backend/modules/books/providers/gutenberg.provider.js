const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { XMLParser } = require('fast-xml-parser');
const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { sanitizeProviderUrl, verifyRemoteUrl } = require('../services/book-validation.service');

const OPDS_SEARCH_URL = 'https://www.gutenberg.org/ebooks/search.opds/';
const CATALOG_CSV_GZ_URL = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz';
const CACHE_DIR = path.join(__dirname, '../../../.cache');
const CATALOG_CACHE_PATH = path.join(CACHE_DIR, 'pg_catalog.csv.gz');
const CATALOG_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_'
});

let parsedCatalogCache = null;

/**
 * RFC-4180 compliant CSV parser for Project Gutenberg's official pg_catalog.csv.
 */
const parseCsv = (csvText) => {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

/**
 * Parses author strings like "Austen, Jane, 1775-1817; Doyle, Arthur Conan, 1859-1930"
 */
const parseAuthorsField = (authorsStr) => {
  if (!authorsStr) return [{ name: 'Unknown Author', birthYear: null, deathYear: null }];
  return authorsStr
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((entry) => {
      const yearsMatch = entry.match(/,\s*(\d{3,4})?\s*-\s*(\d{3,4})?\s*$/);
      let name = entry;
      let birthYear = null;
      let deathYear = null;
      if (yearsMatch) {
        name = entry.slice(0, yearsMatch.index).trim();
        birthYear = yearsMatch[1] ? parseInt(yearsMatch[1], 10) : null;
        deathYear = yearsMatch[2] ? parseInt(yearsMatch[2], 10) : null;
      }
      return { name: name || 'Unknown Author', birthYear, deathYear };
    });
};

/**
 * Downloads & caches Project Gutenberg's official offline CSV catalog.
 */
const loadOfficialCatalog = async () => {
  if (parsedCatalogCache) return parsedCatalogCache;

  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }

  let gzBuffer = null;
  if (fs.existsSync(CATALOG_CACHE_PATH)) {
    const stat = fs.statSync(CATALOG_CACHE_PATH);
    if (Date.now() - stat.mtimeMs < CATALOG_MAX_AGE_MS) {
      gzBuffer = fs.readFileSync(CATALOG_CACHE_PATH);
    }
  }

  if (!gzBuffer) {
    const data = await requestWithRetry('gutenberg', CATALOG_CSV_GZ_URL, {
      responseType: 'arraybuffer',
      timeout: 30000,
      maxRetries: 2,
      minIntervalMs: 500
    });
    gzBuffer = Buffer.from(data);
    fs.writeFileSync(CATALOG_CACHE_PATH, gzBuffer);
  }

  const csvText = zlib.gunzipSync(gzBuffer).toString('utf8');
  const rows = parseCsv(csvText);
  if (rows.length < 2) return [];

  const header = rows[0];
  const idx = {
    id: header.indexOf('Text#'),
    type: header.indexOf('Type'),
    issued: header.indexOf('Issued'),
    title: header.indexOf('Title'),
    language: header.indexOf('Language'),
    authors: header.indexOf('Authors'),
    subjects: header.indexOf('Subjects'),
    locc: header.indexOf('LoCC'),
    bookshelves: header.indexOf('Bookshelves')
  };

  const items = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 6) continue;
    if (r[idx.type] !== 'Text') continue;
    const textId = (r[idx.id] || '').trim();
    const title = (r[idx.title] || '').trim();
    if (!textId || !title) continue;

    items.push({
      gutenbergId: textId,
      issued: (r[idx.issued] || '').trim(),
      title: title.replace(/\s+/g, ' '),
      language: (r[idx.language] || 'unknown').trim().toLowerCase(),
      authorsRaw: (r[idx.authors] || '').trim(),
      subjects: (r[idx.subjects] || '').split(';').map((s) => s.trim()).filter(Boolean),
      bookshelves: (r[idx.bookshelves] || '').split(';').map((s) => s.trim()).filter(Boolean)
    });
  }

  parsedCatalogCache = items;
  return items;
};

/**
 * Fetches official OPDS record for a specific Gutenberg eBook ID to obtain verified links & summary.
 */
const fetchBookOpdsRecord = async (gutenbergId, catalogRow = null) => {
  const cacheKey = `pg_opds_${gutenbergId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const opdsUrl = `https://www.gutenberg.org/ebooks/${gutenbergId}.opds`;
  const xml = await requestWithRetry('gutenberg', opdsUrl, {
    responseType: 'text',
    timeout: 8000,
    maxRetries: 1,
    minIntervalMs: 40
  });

  const parsed = xmlParser.parse(xml);
  const feed = parsed?.feed;
  if (!feed) return null;

  const entries = Array.isArray(feed.entry) ? feed.entry : (feed.entry ? [feed.entry] : []);
  const entry = entries[0];
  if (!entry) return null;

  const links = Array.isArray(entry.link) ? entry.link : (entry.link ? [entry.link] : []);
  const formats = [];
  let coverImage = '';
  let thumbnail = '';
  const relatedSubjects = [];
  const relatedAuthors = [];

  for (const link of links) {
    const rel = link['@_rel'] || '';
    const type = link['@_type'] || '';
    const href = link['@_href'] || '';
    const titleAttr = link['@_title'] || '';
    const length = parseInt(link['@_length'] || '0', 10) || 0;
    const fullHref = href.startsWith('/') ? `https://www.gutenberg.org${href}` : href;

    if (rel === 'http://opds-spec.org/image' && !coverImage) {
      coverImage = sanitizeProviderUrl(fullHref);
    } else if (rel === 'http://opds-spec.org/image/thumbnail' && !thumbnail) {
      thumbnail = sanitizeProviderUrl(fullHref);
    } else if (rel === 'http://opds-spec.org/acquisition' && type === 'application/epub+zip') {
      const cleanUrl = sanitizeProviderUrl(fullHref);
      if (cleanUrl && !formats.some((f) => f.url === cleanUrl)) {
        formats.push({
          type: 'epub',
          mimeType: 'application/epub+zip',
          url: cleanUrl,
          fileSize: length,
          canRead: true,
          canDownload: true
        });
      }
    } else if (rel === 'related' && href.includes('/ebooks/subject/')) {
      relatedSubjects.push(titleAttr.replace(/^On\s+/i, '').replace(/…$/, '').trim());
    } else if (rel === 'related' && href.includes('/ebooks/bookshelf/')) {
      relatedSubjects.push(titleAttr.replace(/^In\s+(Category:\s*)?/i, '').replace(/…$/, '').trim());
    } else if (rel === 'related' && href.includes('/ebooks/author/')) {
      relatedAuthors.push(titleAttr.replace(/^By\s+/i, '').replace(/…$/, '').trim());
    }
  }

  // Verify official HTML & UTF-8 plain text URLs via fast HEAD in parallel
  const candidateHtml = `https://www.gutenberg.org/ebooks/${gutenbergId}.html.images`;
  const candidateTxt = `https://www.gutenberg.org/ebooks/${gutenbergId}.txt.utf-8`;

  const [htmlCheck, txtCheck] = await Promise.all([
    verifyRemoteUrl(candidateHtml, 3500),
    verifyRemoteUrl(candidateTxt, 3500)
  ]);

  if (htmlCheck.ok) {
    formats.push({
      type: 'html',
      mimeType: 'text/html',
      url: candidateHtml,
      fileSize: htmlCheck.contentLength || 0,
      canRead: true,
      canDownload: false
    });
  }
  if (txtCheck.ok) {
    formats.push({
      type: 'txt',
      mimeType: 'text/plain',
      url: candidateTxt,
      fileSize: txtCheck.contentLength || 0,
      canRead: true,
      canDownload: true
    });
  }

  // Extract summary from XHTML content block when available
  let description = '';
  const contentStr = typeof entry.content === 'string'
    ? entry.content
    : JSON.stringify(entry.content || '');
  const summaryMatch = contentStr.match(/Summary:\s*([^}]+?)(?:","|\"\}|<\/p>)/i);
  if (summaryMatch) {
    description = summaryMatch[1].replace(/\\n/g, ' ').replace(/<[^>]+>/g, '').trim();
  }

  const authorDetails = catalogRow
    ? parseAuthorsField(catalogRow.authorsRaw)
    : (relatedAuthors.length > 0
        ? relatedAuthors.map((n) => ({ name: n, birthYear: null, deathYear: null }))
        : [{ name: 'Unknown Author', birthYear: null, deathYear: null }]);

  const preferredEpub =
    formats.find((f) => f.type === 'epub' && f.url.includes('epub3.images')) ||
    formats.find((f) => f.type === 'epub' && f.url.includes('epub.images')) ||
    formats.find((f) => f.type === 'epub');
  const htmlFmt = formats.find((f) => f.type === 'html');
  const txtFmt = formats.find((f) => f.type === 'txt');
  const sourceUrl = `https://www.gutenberg.org/ebooks/${gutenbergId}`;

  const result = {
    source: 'gutenberg',
    sourceId: String(gutenbergId),
    sourceUrl,
    identifiers: {
      gutenbergId: String(gutenbergId)
    },
    title: (catalogRow?.title || entry.title || 'Untitled').trim(),
    authors: authorDetails.map((a) => a.name),
    authorDetails,
    subjects: catalogRow?.subjects?.length ? catalogRow.subjects : relatedSubjects,
    categories: catalogRow?.bookshelves?.length ? catalogRow.bookshelves : relatedSubjects,
    tags: catalogRow?.bookshelves || [],
    language: catalogRow?.language || 'unknown',
    languages: [catalogRow?.language || 'unknown'],
    publishedDate: catalogRow?.issued || '',
    description,
    coverImage: coverImage || thumbnail,
    thumbnail: thumbnail || coverImage,
    formats,
    readUrl: (preferredEpub && preferredEpub.url) || (htmlFmt && htmlFmt.url) || (txtFmt && txtFmt.url) || sourceUrl,
    previewUrl: sourceUrl,
    copyright: false,
    accessType: 'PUBLIC_DOMAIN',
    copyrightStatus: 'Public Domain (Project Gutenberg Official Catalog)',
    license: 'Project Gutenberg License (Public Domain)',
    licenseUrl: 'https://www.gutenberg.org/policy/license.html',
    rightsEvidenceUrl: opdsUrl
  };

  setCached(cacheKey, result, 30 * 60 * 1000);
  return result;
};

/**
 * Searches Project Gutenberg via official OPDS feed.
 */
const searchOpds = async (query, startIndex = 1) => {
  const xml = await requestWithRetry('gutenberg', OPDS_SEARCH_URL, {
    params: { query, start_index: startIndex },
    responseType: 'text',
    timeout: 12000,
    maxRetries: 2,
    minIntervalMs: 300
  });
  const parsed = xmlParser.parse(xml);
  const feed = parsed?.feed;
  if (!feed) return [];

  const entries = Array.isArray(feed.entry) ? feed.entry : (feed.entry ? [feed.entry] : []);
  const ids = [];
  for (const e of entries) {
    const idStr = String(e.id || '');
    const m = idStr.match(/\/ebooks\/(\d+)/);
    if (m) ids.push(m[1]);
  }
  return ids;
};

/**
 * Searches the official Project Gutenberg CSV catalog by title/subject/bookshelf/language
 * and enriches matched records via official OPDS.
 */
const fetchBooks = async (options = {}) => {
  const {
    query = '',
    subjects = [],
    languages = ['en'],
    limit = 30,
    offset = 0
  } = options;

  const catalog = await loadOfficialCatalog();
  const qLower = query.trim().toLowerCase();
  const subjectLowers = subjects.map((s) => s.toLowerCase());
  const langSet = new Set(languages.map((l) => l.toLowerCase()));

  const matched = [];
  for (const row of catalog) {
    if (langSet.size > 0 && !langSet.has(row.language)) continue;
    if (qLower) {
      const hay = `${row.title} ${row.authorsRaw} ${row.subjects.join(' ')} ${row.bookshelves.join(' ')}`.toLowerCase();
      if (!hay.includes(qLower)) continue;
    }
    if (subjectLowers.length > 0) {
      const subHay = `${row.subjects.join(' ')} ${row.bookshelves.join(' ')}`.toLowerCase();
      if (!subjectLowers.some((s) => subHay.includes(s))) continue;
    }
    matched.push(row);
  }

  const slice = matched.slice(offset, offset + limit);
  const books = [];
  const concurrency = 3;

  for (let i = 0; i < slice.length; i += concurrency) {
    const chunk = slice.slice(i, i + concurrency);
    const results = await Promise.all(
      chunk.map((row) =>
        fetchBookOpdsRecord(row.gutenbergId, row).catch(() => null)
      )
    );
    for (const b of results) {
      if (b) books.push(b);
    }
  }

  return {
    books,
    totalMatches: matched.length
  };
};

module.exports = {
  providerName: 'gutenberg',
  loadOfficialCatalog,
  fetchBookOpdsRecord,
  searchOpds,
  fetchBooks
};
