const axios = require('axios');
const { normalizeIsbn } = require('../utils/isbnDeduplication');

// In-memory cache for Open Library responses
const cache = new Map();
const CACHE_TTL = 15 * 60 * 1000;

const getCached = (key) => {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiry) {
    cache.delete(key);
    return null;
  }
  return item.data;
};

const setCache = (key, data) => {
  cache.set(key, { data, expiry: Date.now() + CACHE_TTL });
};

// Retry helper with exponential backoff
const fetchWithRetry = async (url, params, maxRetries = 3) => {
  let attempt = 0;
  let delay = 1000;

  while (attempt < maxRetries) {
    try {
      const response = await axios.get(url, {
        params,
        timeout: 12000,
        headers: { 'User-Agent': 'AthenaeumLMS/2.0 (DualBookIntegration; contact: admin@library.com)' }
      });
      return response.data;
    } catch (err) {
      attempt++;
      const status = err.response ? err.response.status : null;

      if (status && status >= 400 && status < 500 && status !== 429) {
        console.warn(`Open Library Client Error [${status}]:`, err.message);
        throw err;
      }

      if (attempt >= maxRetries) {
        console.error(`Open Library Request Failed after ${maxRetries} attempts:`, err.message);
        throw err;
      }

      const backoff = status === 429 ? delay * 2 : delay;
      await new Promise((resolve) => setTimeout(resolve, backoff));
      delay *= 2;
    }
  }
};

// Normalize Open Library search doc into canonical Book schema format
const normalizeOpenLibraryDoc = (doc) => {
  if (!doc) return null;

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

  // Cover image from Open Library Cover API
  let coverImage = '';
  let thumbnailImage = '';
  if (doc.cover_i) {
    coverImage = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
    thumbnailImage = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`;
  } else if (chosenPrimaryIsbn) {
    coverImage = `https://covers.openlibrary.org/b/isbn/${chosenPrimaryIsbn}-L.jpg`;
    thumbnailImage = `https://covers.openlibrary.org/b/isbn/${chosenPrimaryIsbn}-M.jpg`;
  }

  const authors = Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name : ['Unknown Author'];
  const author = authors.join(', ');
  const subjects = Array.isArray(doc.subject) ? doc.subject.slice(0, 5) : [];
  const editions = Array.isArray(doc.edition_key) ? doc.edition_key : [];

  return {
    source: 'open_library',
    sourceProviders: ['open_library'],
    externalId: workId || editions[0] || '',
    openLibraryWorkId: workId,
    openLibraryEditionIds: editions.slice(0, 10),
    googleBooksVolumeIds: [],
    title: (doc.title || 'Untitled').trim(),
    subtitle: (doc.subtitle || '').trim(),
    author,
    authors,
    publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : (doc.publisher || ''),
    publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : '',
    description: '',
    isbn10: canonicalIsbn10,
    isbn13: canonicalIsbn13,
    isbn: chosenPrimaryIsbn,
    pageCount: doc.number_of_pages_median || 0,
    numberOfPages: doc.number_of_pages_median || 0,
    categories: subjects,
    categoryName: subjects[0] || 'General',
    averageRating: doc.ratings_average || 0,
    ratingsCount: doc.ratings_count || 0,
    language: Array.isArray(doc.language) ? doc.language[0].toLowerCase().trim() : 'en',
    coverImage,
    thumbnailImage: thumbnailImage || coverImage,
    previewLink: `https://openlibrary.org${doc.key || ''}`,
    buyLink: '',
    externalLinks: {
      preview: `https://openlibrary.org${doc.key || ''}`,
      purchase: '',
      info: `https://openlibrary.org${doc.key || ''}`
    }
  };
};

/**
 * Search Open Library by free query with pagination
 */
const searchOpenLibrary = async (query, limit = 20, page = 1) => {
  const cacheKey = `ol_${query}_${limit}_${page}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const url = 'https://openlibrary.org/search.json';
    const params = {
      q: query,
      limit: Math.min(Math.max(limit, 1), 100),
      page: Math.max(page, 1),
      fields: 'key,title,subtitle,author_name,first_publish_year,isbn,cover_i,publisher,language,number_of_pages_median,subject,edition_key,ratings_average,ratings_count'
    };

    const data = await fetchWithRetry(url, params);
    const docs = data.docs || [];
    const formatted = docs.map(normalizeOpenLibraryDoc).filter(Boolean);

    setCache(cacheKey, { books: formatted, totalItems: data.numFound || 0 });
    return { books: formatted, totalItems: data.numFound || 0 };
  } catch (error) {
    console.error('Open Library Search API error:', error.message);
    return { books: [], totalItems: 0 };
  }
};

/**
 * Fetch Open Library book by ISBN
 */
const getOpenLibraryBookByIsbn = async (isbn) => {
  const { primaryIsbn } = normalizeIsbn(isbn);
  if (!primaryIsbn) return null;

  const result = await searchOpenLibrary(`isbn:${primaryIsbn}`, 5, 1);
  if (result.books && result.books.length > 0) {
    return result.books[0];
  }
  return null;
};

/**
 * Fetch detailed work metadata from Open Library by Work ID
 */
const getOpenLibraryBookById = async (workId) => {
  const cleanId = workId.replace('/works/', '');
  const cacheKey = `ol_work_${cleanId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://openlibrary.org/works/${cleanId}.json`;
    const work = await fetchWithRetry(url, {});

    let description = '';
    if (typeof work.description === 'string') {
      description = work.description;
    } else if (work.description && work.description.value) {
      description = work.description.value;
    }

    let coverImage = '';
    if (Array.isArray(work.covers) && work.covers[0]) {
      coverImage = `https://covers.openlibrary.org/b/id/${work.covers[0]}-L.jpg`;
    }

    const formatted = {
      source: 'open_library',
      sourceProviders: ['open_library'],
      externalId: cleanId,
      openLibraryWorkId: cleanId,
      title: work.title || 'Untitled',
      description,
      coverImage,
      categories: Array.isArray(work.subjects) ? work.subjects.slice(0, 5) : []
    };

    setCache(cacheKey, formatted);
    return formatted;
  } catch (error) {
    console.error('Open Library getById error:', error.message);
    return null;
  }
};

module.exports = {
  searchOpenLibrary,
  getOpenLibraryBookByIsbn,
  getOpenLibraryBookById,
  normalizeOpenLibraryDoc
};
