const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const ADVANCED_SEARCH_URL = 'https://archive.org/advancedsearch.php';

const isSafePublicLicense = (metadata = {}) => {
  if (metadata['access-restricted-item'] === 'true' || metadata['access-restricted-item'] === true) {
    return { allowed: false, reason: 'access-restricted-item' };
  }
  const collection = Array.isArray(metadata.collection) ? metadata.collection.join(' ') : String(metadata.collection || '');
  if (/inlibrary|printdisabled|borrow/i.test(collection)) {
    return { allowed: false, reason: 'controlled-digital-lending' };
  }

  const rawDate = String(
    (Array.isArray(metadata.date) ? metadata.date[0] : metadata.date) ||
    metadata.year ||
    ''
  );
  const yearMatch = rawDate.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  const pubYear = yearMatch ? parseInt(yearMatch[1], 10) : null;

  const licenseUrl = String(metadata.licenseurl || '').toLowerCase();
  const rights = String(metadata.rights || '').toLowerCase();
  const copyrightStatus = String(metadata['possible-copyright-status'] || '').toLowerCase();

  const isPdLicense =
    licenseUrl.includes('publicdomain') ||
    licenseUrl.includes('zero/1.0') ||
    licenseUrl.includes('mark/1.0') ||
    /\bpublic domain\b/i.test(rights) ||
    /not in copyright|public domain/i.test(copyrightStatus);

  // Require pre-1929 publication date to prevent user-uploaded copyrighted books from bypassing PD checks
  if (!pubYear || pubYear > 1928) {
    return { allowed: false, reason: 'missing-or-post-1928-publication-year' };
  }

  if (!isPdLicense) {
    return { allowed: false, reason: 'unverified-rights' };
  }

  return {
    allowed: true,
    publicationYear: pubYear,
    accessType: 'PUBLIC_DOMAIN',
    license: 'Public Domain',
    licenseUrl: metadata.licenseurl || 'https://creativecommons.org/publicdomain/mark/1.0/'
  };
};

const fetchItemMetadata = async (identifier) => {
  const cacheKey = `ia_meta_${identifier}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await requestWithRetry('internetarchive', `https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
    timeout: 12000,
    maxRetries: 2,
    minIntervalMs: 350
  });

  if (!data || !data.metadata) return null;
  setCached(cacheKey, data, 30 * 60 * 1000);
  return data;
};

const normalizeArchiveItem = async (doc) => {
  if (!doc || !doc.identifier || !doc.title) return null;

  const metaData = await fetchItemMetadata(doc.identifier);
  if (!metaData || !metaData.metadata) return null;

  const meta = metaData.metadata;
  const rightsCheck = isSafePublicLicense(meta);
  if (!rightsCheck.allowed) return null;

  const files = Array.isArray(metaData.files) ? metaData.files : [];
  const formats = [];

  // Reject items that have encrypted/lending-only flags on files
  const hasEncrypted = files.some((f) => /_encrypted\.|lending/i.test(f.name || '') || f.private === 'true' || f.private === true);
  if (hasEncrypted) return null;

  const epubFile = files.find((f) => /\.epub$/i.test(f.name || '') && !f.private);
  const pdfFile = files.find((f) => /\.pdf$/i.test(f.name || '') && !/_bw\.pdf$/i.test(f.name || '') && !f.private);
  const txtFile = files.find((f) => /(_djvu\.txt|\.txt)$/i.test(f.name || '') && !/_meta\./i.test(f.name || '') && !f.private);

  const encodeFileUrl = (filename) =>
    sanitizeProviderUrl(`https://archive.org/download/${encodeURIComponent(doc.identifier)}/${filename.split('/').map(encodeURIComponent).join('/')}`);

  if (epubFile) {
    const url = encodeFileUrl(epubFile.name);
    if (url) {
      formats.push({
        type: 'epub',
        mimeType: 'application/epub+zip',
        url,
        fileSize: parseInt(epubFile.size || '0', 10) || 0,
        canRead: true,
        canDownload: true
      });
    }
  }
  if (pdfFile) {
    const url = encodeFileUrl(pdfFile.name);
    if (url) {
      formats.push({
        type: 'pdf',
        mimeType: 'application/pdf',
        url,
        fileSize: parseInt(pdfFile.size || '0', 10) || 0,
        canRead: true,
        canDownload: true
      });
    }
  }
  if (txtFile) {
    const url = encodeFileUrl(txtFile.name);
    if (url) {
      formats.push({
        type: 'txt',
        mimeType: 'text/plain',
        url,
        fileSize: parseInt(txtFile.size || '0', 10) || 0,
        canRead: true,
        canDownload: true
      });
    }
  }

  if (formats.length === 0) return null;

  const rawCreators = Array.isArray(meta.creator) ? meta.creator : (meta.creator ? [meta.creator] : []);
  const authors = rawCreators.map((c) => String(c).trim()).filter(Boolean);
  const rawSubjects = Array.isArray(meta.subject) ? meta.subject : (meta.subject ? [meta.subject] : []);
  const subjects = rawSubjects.map((s) => String(s).trim()).filter(Boolean);
  const rawLang = Array.isArray(meta.language) ? meta.language[0] : (meta.language || '');
  const langNorm = String(rawLang).toLowerCase().trim();
  if (!['en', 'eng', 'english'].includes(langNorm)) return null;

  const sourceUrl = `https://archive.org/details/${encodeURIComponent(doc.identifier)}`;
  const coverImage = `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`;

  const description = Array.isArray(meta.description)
    ? meta.description.join('\n')
    : String(meta.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  const preferred = formats.find((f) => f.type === 'epub') || formats.find((f) => f.type === 'pdf') || formats[0];

  return {
    source: 'internet_archive',
    sourceId: doc.identifier,
    sourceUrl,
    identifiers: {
      internetArchiveId: doc.identifier
    },
    title: String(Array.isArray(meta.title) ? meta.title[0] : meta.title).trim(),
    authors: authors.length > 0 ? authors : ['Unknown Author'],
    publisher: String(Array.isArray(meta.publisher) ? meta.publisher[0] : (meta.publisher || '')),
    publishedDate: String(Array.isArray(meta.date) ? meta.date[0] : (meta.date || meta.year || '')),
    publicationYear: rightsCheck.publicationYear || null,
    description,
    subjects: subjects.slice(0, 12),
    categories: subjects.slice(0, 6),
    language: 'en',
    languages: ['en'],
    coverImage,
    thumbnail: coverImage,
    formats,
    readUrl: preferred ? preferred.url : sourceUrl,
    previewUrl: sourceUrl,
    copyright: false,
    accessType: rightsCheck.accessType,
    copyrightStatus: String(meta.rights || meta['possible-copyright-status'] || rightsCheck.license),
    license: rightsCheck.license,
    licenseUrl: rightsCheck.licenseUrl,
    rightsEvidenceUrl: sourceUrl,
    sourceDownloadCount: Number(doc.downloads) || 0
  };
};

const fetchBooks = async (options = {}) => {
  const {
    query = 'subject:fiction',
    language = 'eng',
    rows = 20,
    page = 1
  } = options;

  if (language && !['en', 'eng', 'english'].includes(String(language).toLowerCase())) {
    return { books: [], totalItems: 0 };
  }

  const langClause = '(language:eng OR language:English)';

  const fullQuery = `mediatype:texts AND ${query} AND ${langClause} AND date:[1700 TO 1928] AND NOT collection:inlibrary AND (licenseurl:*publicdomain* OR licenseurl:*mark*)`;

  const cacheKey = `ia_search_${fullQuery}_${rows}_${page}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await requestWithRetry('internetarchive', ADVANCED_SEARCH_URL, {
      params: {
        q: fullQuery,
        fl: 'identifier,title,creator,language,rights,licenseurl,subject,downloads',
        sort: 'downloads desc',
        rows: Math.min(Math.max(rows, 1), 50),
        page: Math.max(page, 1),
        output: 'json'
      },
      timeout: 15000,
      maxRetries: 2,
      minIntervalMs: 400
    });

    const docs = Array.isArray(data?.response?.docs) ? data.response.docs : [];
    const books = [];
    const concurrency = 3;

    for (let i = 0; i < docs.length; i += concurrency) {
      const chunk = docs.slice(i, i + concurrency);
      const normalized = await Promise.all(
        chunk.map((d) => normalizeArchiveItem(d).catch(() => null))
      );
      for (const b of normalized) {
        if (b) books.push(b);
      }
    }

    const out = { books, totalItems: data?.response?.numFound || 0 };
    setCached(cacheKey, out, 15 * 60 * 1000);
    return out;
  } catch (err) {
    console.warn('[InternetArchiveProvider] Search failed:', err.message);
    return { books: [], totalItems: 0 };
  }
};

module.exports = {
  providerName: 'internet_archive',
  fetchBooks,
  fetchItemMetadata
};
