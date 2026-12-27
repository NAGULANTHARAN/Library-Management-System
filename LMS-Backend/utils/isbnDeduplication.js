/**
 * ISBN and Book Deduplication Utility
 * Provides ISBN-10 / ISBN-13 checksum validation, conversion,
 * string normalization, and conservative book matching.
 */

// Cleans an ISBN string of dashes, spaces, and other non-alphanumeric chars
const cleanIsbn = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/[^0-9X]/gi, '').toUpperCase().trim();
};

// Validates ISBN-10 checksum
const isValidIsbn10 = (isbn) => {
  const cleaned = cleanIsbn(isbn);
  if (cleaned.length !== 10) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const digit = parseInt(cleaned[i], 10);
    if (isNaN(digit)) return false;
    sum += digit * (10 - i);
  }

  const lastChar = cleaned[9];
  const lastVal = lastChar === 'X' ? 10 : parseInt(lastChar, 10);
  if (isNaN(lastVal)) return false;
  sum += lastVal;

  return sum % 11 === 0;
};

// Validates ISBN-13 checksum
const isValidIsbn13 = (isbn) => {
  const cleaned = cleanIsbn(isbn);
  if (cleaned.length !== 13) return false;

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(cleaned[i], 10);
    if (isNaN(digit)) return false;
    sum += digit * (i % 2 === 0 ? 1 : 3);
  }

  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === parseInt(cleaned[12], 10);
};

// Converts a valid ISBN-10 to its ISBN-13 equivalent (978 prefix)
const isbn10ToIsbn13 = (isbn10) => {
  const cleaned = cleanIsbn(isbn10);
  if (!isValidIsbn10(cleaned)) return '';

  const core = '978' + cleaned.substring(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(core[i], 10);
    sum += digit * (i % 2 === 0 ? 1 : 3);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return core + checkDigit;
};

// Normalizes and returns canonical { isbn10, isbn13, primaryIsbn }
const normalizeIsbn = (rawIsbn) => {
  const cleaned = cleanIsbn(rawIsbn);
  let isbn10 = '';
  let isbn13 = '';

  if (cleaned.length === 10 && isValidIsbn10(cleaned)) {
    isbn10 = cleaned;
    isbn13 = isbn10ToIsbn13(cleaned);
  } else if (cleaned.length === 13 && isValidIsbn13(cleaned)) {
    isbn13 = cleaned;
    if (cleaned.startsWith('978')) {
      // derive ISBN-10 if reversible
      const core = cleaned.substring(3, 12);
      let sum = 0;
      for (let i = 0; i < 9; i++) {
        sum += parseInt(core[i], 10) * (10 - i);
      }
      const rem = 11 - (sum % 11);
      const check = rem === 10 ? 'X' : rem === 11 ? '0' : String(rem);
      const candidate10 = core + check;
      if (isValidIsbn10(candidate10)) {
        isbn10 = candidate10;
      }
    }
  } else if (cleaned.length === 10 || cleaned.length === 13) {
    // If checksum is invalid but length matches, store as unverified fallback
    if (cleaned.length === 10) isbn10 = cleaned;
    if (cleaned.length === 13) isbn13 = cleaned;
  }

  const primaryIsbn = isbn13 || isbn10 || cleaned;
  return { isbn10, isbn13, primaryIsbn };
};

// Normalize text string for conservative string comparison
const normalizeText = (text) => {
  if (!text || typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9\s]/g, '') // remove punctuation
    .replace(/\s+/g, ' ')
    .trim();
};

// Conservative matching for books without valid ISBNs
const matchesWithoutIsbn = (bookA, bookB) => {
  const titleA = normalizeText(bookA.title);
  const titleB = normalizeText(bookB.title);
  if (!titleA || !titleB) return false;
  if (titleA !== titleB) return false;

  // Compare authors
  const authorA = normalizeText(bookA.author || (Array.isArray(bookA.authors) ? bookA.authors.join(' ') : ''));
  const authorB = normalizeText(bookB.author || (Array.isArray(bookB.authors) ? bookB.authors.join(' ') : ''));

  if (!authorA || !authorB) return false;

  // Check if authors have significant overlap (e.g., last names match)
  const authorsMatch = authorA.includes(authorB) || authorB.includes(authorA);
  if (!authorsMatch) return false;

  // Check language if both have it specified
  if (bookA.language && bookB.language) {
    const langA = bookA.language.toLowerCase().trim();
    const langB = bookB.language.toLowerCase().trim();
    if (langA !== langB && langA.length === 2 && langB.length === 2) {
      return false; // Different language edition
    }
  }

  return true;
};

// Safely merge complementary metadata from incoming book into existing book
// Rule: Never overwrite non-empty local fields; enrich missing attributes; never touch inventory/circulation
const mergeBookMetadata = (existingBook, incoming) => {
  const updates = {};
  let modified = false;

  // Subtitle
  if (!existingBook.subtitle && incoming.subtitle) {
    updates.subtitle = incoming.subtitle;
    modified = true;
  }

  // Description (prefer longer/more detailed description)
  if ((!existingBook.description && incoming.description) ||
      (incoming.description && incoming.description.length > (existingBook.description || '').length + 50)) {
    updates.description = incoming.description;
    modified = true;
  }

  // Publisher
  if (!existingBook.publisher && incoming.publisher) {
    updates.publisher = incoming.publisher;
    modified = true;
  }

  // Published Date
  if (!existingBook.publishedDate && incoming.publishedDate) {
    updates.publishedDate = incoming.publishedDate;
    modified = true;
  }

  // Page Count
  if ((!existingBook.numberOfPages || existingBook.numberOfPages === 0) && incoming.numberOfPages) {
    updates.numberOfPages = incoming.numberOfPages;
    updates.pageCount = incoming.numberOfPages;
    modified = true;
  }

  // Cover Image
  if (!existingBook.coverImage && incoming.coverImage) {
    updates.coverImage = incoming.coverImage;
    modified = true;
  }

  // Thumbnail Image
  if (!existingBook.thumbnailImage && (incoming.thumbnailImage || incoming.coverImage)) {
    updates.thumbnailImage = incoming.thumbnailImage || incoming.coverImage;
    modified = true;
  }

  // Preview link
  if (!existingBook.previewLink && incoming.previewLink) {
    updates.previewLink = incoming.previewLink;
    modified = true;
  }

  // External Purchase link
  if (!existingBook.externalPurchaseLink && (incoming.externalPurchaseLink || incoming.buyLink)) {
    updates.externalPurchaseLink = incoming.externalPurchaseLink || incoming.buyLink;
    modified = true;
  }

  // Average Rating
  if ((!existingBook.averageRating || existingBook.averageRating === 0) && incoming.averageRating) {
    updates.averageRating = incoming.averageRating;
    modified = true;
  }

  // External IDs and source providers arrays
  const sourceProviders = new Set(existingBook.sourceProviders || []);
  if (incoming.source) sourceProviders.add(incoming.source);
  if (incoming.sourceProviders && Array.isArray(incoming.sourceProviders)) {
    incoming.sourceProviders.forEach(s => sourceProviders.add(s));
  }
  updates.sourceProviders = Array.from(sourceProviders);

  // Google Books Volume IDs
  const gbIds = new Set(existingBook.googleBooksVolumeIds || []);
  if (incoming.source === 'google_books' && incoming.externalId) {
    gbIds.add(incoming.externalId);
  }
  if (incoming.googleBooksVolumeIds && Array.isArray(incoming.googleBooksVolumeIds)) {
    incoming.googleBooksVolumeIds.forEach(id => gbIds.add(id));
  }
  if (gbIds.size > (existingBook.googleBooksVolumeIds || []).length) {
    updates.googleBooksVolumeIds = Array.from(gbIds);
    modified = true;
  }

  // Open Library Work ID
  if (!existingBook.openLibraryWorkId && incoming.openLibraryWorkId) {
    updates.openLibraryWorkId = incoming.openLibraryWorkId;
    modified = true;
  }

  // Open Library Edition IDs
  const olEditionIds = new Set(existingBook.openLibraryEditionIds || []);
  if (incoming.source === 'open_library' && incoming.externalId) {
    olEditionIds.add(incoming.externalId);
  }
  if (incoming.openLibraryEditionIds && Array.isArray(incoming.openLibraryEditionIds)) {
    incoming.openLibraryEditionIds.forEach(id => olEditionIds.add(id));
  }
  if (olEditionIds.size > (existingBook.openLibraryEditionIds || []).length) {
    updates.openLibraryEditionIds = Array.from(olEditionIds);
    modified = true;
  }

  // Categories list
  const categories = new Set(existingBook.categories || []);
  if (Array.isArray(incoming.categories)) {
    incoming.categories.forEach(c => categories.add(c));
  }
  if (categories.size > (existingBook.categories || []).length) {
    updates.categories = Array.from(categories);
    modified = true;
  }

  // External Links map
  const existingLinks = existingBook.externalLinks || {};
  const newLinks = { ...existingLinks };
  if (incoming.externalLinks) {
    Object.assign(newLinks, incoming.externalLinks);
  }
  if (incoming.previewLink) newLinks.preview = incoming.previewLink;
  if (incoming.buyLink || incoming.externalPurchaseLink) newLinks.purchase = incoming.buyLink || incoming.externalPurchaseLink;
  updates.externalLinks = newLinks;

  updates.lastSyncedAt = new Date();

  return { updates, modified };
};

module.exports = {
  cleanIsbn,
  isValidIsbn10,
  isValidIsbn13,
  isbn10ToIsbn13,
  normalizeIsbn,
  normalizeText,
  matchesWithoutIsbn,
  mergeBookMetadata
};
