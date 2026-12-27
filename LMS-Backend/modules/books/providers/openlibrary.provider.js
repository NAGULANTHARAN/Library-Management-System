const { requestWithRetry, getCached, setCached } = require('./httpClient');
const { normalizeIsbn } = require('../../../utils/isbnDeduplication');
const { sanitizeProviderUrl } = require('../services/book-validation.service');

const SEARCH_URL = 'https://openlibrary.org/search.json';

const normalizeOpenLibraryDoc = (doc) => {
  if (!doc || !doc.title) return null;

  const workId = doc.key ? doc.key.replace('/works/', '') : '';
  const isbns = Array.isArray(doc.isbn) ? doc.isbn : [];

  let canonicalIsbn10 = '';
  let canonicalIsbn13 = '';
  let chosenPrimaryIsbn = '';

  for (const raw of isbns) {
    const { isbn10, isbn13, primaryIsbn } = normalizeIsbn(raw);
    if (!canonicalIsbn13 && isbn13) canonicalIsbn13 = isbn13;
    if (!canonicalIsbn10 && isbn10) canonicalIsbn10 = isbn10;
    if (!chosenPrimaryIsbn && primaryIsbn) chosenPrimaryIsbn = primaryIsbn;
  }

  let coverImage = '';
  let thumbnail = '';
  if (doc.cover_i) {
    coverImage = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
    thumbnail = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`;
  } else if (chosenPrimaryIsbn) {
    coverImage = `https://covers.openlibrary.org/b/isbn/${chosenPrimaryIsbn}-L.jpg`;
    thumbnail = `https://covers.openlibrary.org/b/isbn/${chosenPrimaryIsbn}-M.jpg`;
  }

  const authors = Array.isArray(doc.author_name) && doc.author_name.length > 0
    ? doc.author_name
    : ['Unknown Author'];
  const subjects = Array.isArray(doc.subject) ? doc.subject.slice(0, 10) : [];
  const editions = Array.isArray(doc.edition_key) ? doc.edition_key : [];
  const sourceUrl = sanitizeProviderUrl(`https://openlibrary.org${doc.key || ''}`);

  // Strictly classify Open Library access: never mark borrowable/printdisabled as freely downloadable
  const ebookAccess = (doc.ebook_access || '').toLowerCase();
  let accessType = 'PREVIEW_ONLY';
  let copyrightStatus = 'Open Library Metadata / Preview Reference';

  if (ebookAccess === 'public' && doc.public_scan_b === true) {
    accessType = 'AUTHORIZED_FREE';
    copyrightStatus = 'Open Library Public Scan (Read Online on Open Library)';
  } else if (ebookAccess === 'borrowable') {
    accessType = 'BORROW_ONLY';
    copyrightStatus = 'Controlled Digital Lending (Borrow Only on Open Library)';
  } else if (ebookAccess === 'printdisabled') {
    accessType = 'RESTRICTED';
    copyrightStatus = 'Print-Disabled Access Only';
  }

  const langCode = Array.isArray(doc.language) && doc.language[0]
    ? doc.language[0].toLowerCase().trim()
    : 'unknown';

  const normalizedLang = (langCode === 'eng' || langCode === 'en') ? 'en' : langCode;

  return {
    source: 'open_library',
    sourceId: workId || editions[0] || '',
    sourceUrl,
    identifiers: {
      openLibraryId: workId
    },
    openLibraryWorkId: workId,
    openLibraryEditionIds: editions.slice(0, 10),
    title: doc.title.trim(),
    subtitle: (doc.subtitle || '').trim(),
    authors,
    publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : (doc.publisher || ''),
    publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : '',
    publicationYear: doc.first_publish_year || null,
    isbn10: canonicalIsbn10,
    isbn13: canonicalIsbn13,
    isbn: chosenPrimaryIsbn,
    pageCount: doc.number_of_pages_median || 0,
    subjects,
    categories: subjects.slice(0, 5),
    language: normalizedLang,
    languages: [normalizedLang],
    coverImage: sanitizeProviderUrl(coverImage),
    thumbnail: sanitizeProviderUrl(thumbnail || coverImage),
    formats: [],
    readUrl: accessType === 'AUTHORIZED_FREE' ? sourceUrl : '',
    previewUrl: sourceUrl,
    accessType,
    copyrightStatus,
    rightsEvidenceUrl: sourceUrl,
    averageRating: doc.ratings_average || 0
  };
};

const fetchBooks = async (options = {}) => {
  const { query = 'subject:fiction', limit = 20, page = 1 } = options;
  const cacheKey = `ol_search_${query}_${limit}_${page}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await requestWithRetry('openlibrary', SEARCH_URL, {
      params: {
        q: query,
        limit: Math.min(Math.max(limit, 1), 100),
        page: Math.max(page, 1),
        fields: 'key,title,subtitle,author_name,author_key,first_publish_year,isbn,cover_i,publisher,language,number_of_pages_median,subject,edition_key,ebook_access,public_scan_b,ratings_average'
      },
      timeout: 12000,
      maxRetries: 2,
      minIntervalMs: 400
    });

    const docs = Array.isArray(data?.docs) ? data.docs : [];
    const books = docs.map(normalizeOpenLibraryDoc).filter(Boolean);
    const out = { books, totalItems: data?.numFound || 0 };
    setCached(cacheKey, out, 15 * 60 * 1000);
    return out;
  } catch (err) {
    console.warn('[OpenLibraryProvider] Search unavailable:', err.message);
    return { books: [], totalItems: 0 };
  }
};

const fetchWorkDetails = async (workId) => {
  const cleanId = String(workId || '').replace('/works/', '').trim();
  if (!cleanId) return null;

  const cacheKey = `ol_work_${cleanId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const work = await requestWithRetry('openlibrary', `https://openlibrary.org/works/${cleanId}.json`, {
      timeout: 10000,
      maxRetries: 2,
      minIntervalMs: 400
    });

    const description = typeof work.description === 'string'
      ? work.description
      : (work.description?.value || '');
    const coverImage = Array.isArray(work.covers) && work.covers[0]
      ? `https://covers.openlibrary.org/b/id/${work.covers[0]}-L.jpg`
      : '';

    const out = {
      openLibraryWorkId: cleanId,
      title: work.title || '',
      description,
      coverImage,
      subjects: Array.isArray(work.subjects) ? work.subjects.slice(0, 10) : []
    };
    setCached(cacheKey, out, 30 * 60 * 1000);
    return out;
  } catch {
    return null;
  }
};

const fetchAuthorDetails = async (authorId) => {
  const cleanId = String(authorId || '').replace('/authors/', '').trim();
  if (!cleanId) return null;

  const cacheKey = `ol_author_${cleanId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await requestWithRetry('openlibrary', `https://openlibrary.org/authors/${cleanId}.json`, {
      timeout: 10000,
      maxRetries: 1,
      minIntervalMs: 400
    });
    const birthMatch = String(data.birth_date || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
    const deathMatch = String(data.death_date || '').match(/\b(1[0-9]{3}|20[0-9]{2})\b/);

    const out = {
      name: data.name || '',
      birthYear: birthMatch ? parseInt(birthMatch[1], 10) : null,
      deathYear: deathMatch ? parseInt(deathMatch[1], 10) : null
    };
    setCached(cacheKey, out, 60 * 60 * 1000);
    return out;
  } catch {
    return null;
  }
};

module.exports = {
  providerName: 'open_library',
  fetchBooks,
  fetchWorkDetails,
  fetchAuthorDetails,
  normalizeOpenLibraryDoc
};
