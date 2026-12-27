const Book = require('../../../models/Book');
const Counter = require('../../../models/Counter');
const { normalizeIsbn, normalizeText } = require('../../../utils/isbnDeduplication');

/**
 * Checks whether two books represent the same work & language edition
 * when no shared ISBN or provider ID exists.
 */
const matchesTitleAndAuthor = (bookA, bookB) => {
  const titleA = normalizeText(bookA.normalizedTitle || bookA.title);
  const titleB = normalizeText(bookB.normalizedTitle || bookB.title);
  if (!titleA || !titleB || titleA !== titleB) return false;

  const langA = (bookA.language || 'en').toLowerCase().slice(0, 2);
  const langB = (bookB.language || 'en').toLowerCase().slice(0, 2);
  if (langA !== langB) return false;

  const authA = normalizeText((bookA.authors && bookA.authors.join(' ')) || bookA.author || '');
  const authB = normalizeText((bookB.authors && bookB.authors.join(' ')) || bookB.author || '');
  if (!authA || !authB) return false;

  // Require clear author overlap to avoid merging distinct books with identical titles
  if (authA === authB || authA.includes(authB) || authB.includes(authA)) {
    return true;
  }

  const tokensA = new Set(authA.split(' ').filter((t) => t.length > 2));
  const tokensB = authB.split(' ').filter((t) => t.length > 2);
  const overlap = tokensB.filter((t) => tokensA.has(t));
  return overlap.length > 0 && overlap.length >= Math.min(tokensA.size, tokensB.length);
};

/**
 * Finds an existing Book document in MongoDB matching ISBNs, provider IDs,
 * or conservative normalized title + author + language.
 */
const findExistingBook = async (candidate) => {
  const { isbn10, isbn13, primaryIsbn } = normalizeIsbn(
    candidate.isbn || candidate.isbn13 || candidate.isbn10 || ''
  );

  // 1. Match by ISBN
  const isbnConditions = [];
  if (isbn13) isbnConditions.push({ isbn13 }, { isbn: isbn13 });
  if (isbn10) isbnConditions.push({ isbn10 }, { isbn: isbn10 });
  if (primaryIsbn) isbnConditions.push({ isbn: primaryIsbn });

  if (isbnConditions.length > 0) {
    const byIsbn = await Book.findOne({ $or: isbnConditions });
    if (byIsbn) return byIsbn;
  }

  // 2. Match by Provider / External IDs
  const idConditions = [];
  const ids = candidate.identifiers || {};
  if (ids.gutenbergId) idConditions.push({ 'identifiers.gutenbergId': ids.gutenbergId });
  if (ids.openLibraryId) {
    idConditions.push({ 'identifiers.openLibraryId': ids.openLibraryId });
    idConditions.push({ openLibraryWorkId: ids.openLibraryId });
  }
  if (ids.googleBooksId) {
    idConditions.push({ 'identifiers.googleBooksId': ids.googleBooksId });
    idConditions.push({ googleBooksVolumeIds: ids.googleBooksId });
  }
  if (ids.internetArchiveId) idConditions.push({ 'identifiers.internetArchiveId': ids.internetArchiveId });
  if (ids.standardEbooksId) idConditions.push({ 'identifiers.standardEbooksId': ids.standardEbooksId });
  if (ids.wikisourceId) idConditions.push({ 'identifiers.wikisourceId': ids.wikisourceId });
  if (candidate.source && candidate.sourceId) {
    idConditions.push({
      sources: { $elemMatch: { provider: candidate.source, externalId: candidate.sourceId } }
    });
  }

  if (idConditions.length > 0) {
    const byId = await Book.findOne({ $or: idConditions });
    if (byId) return byId;
  }

  // 3. Conservative match by normalizedTitle + language + author
  const normTitle = candidate.normalizedTitle || normalizeText(candidate.title);
  if (normTitle) {
    const lang = (candidate.language || 'en').toLowerCase();
    const candidates = await Book.find({ normalizedTitle: normTitle, language: lang }).limit(10);
    const matched = candidates.find((existing) => matchesTitleAndAuthor(existing, candidate));
    if (matched) return matched;
  }

  return null;
};

const ACCESS_RANK = {
  PUBLIC_DOMAIN: 5,
  OPEN_LICENSE: 4,
  AUTHORIZED_FREE: 3,
  PREVIEW_ONLY: 2,
  BORROW_ONLY: 1,
  RESTRICTED: 0,
  UNKNOWN: 0
};

/**
 * Merges incoming normalized metadata, formats, and source links into an existing Book
 * without touching physical inventory counts.
 */
const mergeBookFields = (existing, incoming) => {
  const updates = {};
  let changed = false;

  const fillIfEmpty = (field, value) => {
    if (!existing[field] && value) {
      updates[field] = value;
      changed = true;
    }
  };

  fillIfEmpty('subtitle', incoming.subtitle);
  fillIfEmpty('publisher', incoming.publisher);
  fillIfEmpty('publishedDate', incoming.publishedDate);
  fillIfEmpty('publicationYear', incoming.publicationYear);
  fillIfEmpty('coverImage', incoming.coverImage);
  fillIfEmpty('thumbnail', incoming.thumbnail || incoming.coverImage);
  fillIfEmpty('thumbnailImage', incoming.thumbnail || incoming.coverImage);
  fillIfEmpty('isbn10', incoming.isbn10);
  fillIfEmpty('isbn13', incoming.isbn13);
  fillIfEmpty('isbn', incoming.isbn);
  fillIfEmpty('category', incoming.category);

  if ((!existing.description && incoming.description) ||
      (incoming.description && incoming.description.length > (existing.description || '').length + 60)) {
    updates.description = incoming.description;
    changed = true;
  }

  if ((!existing.pageCount || existing.pageCount === 0) && incoming.pageCount > 0) {
    updates.pageCount = incoming.pageCount;
    updates.numberOfPages = incoming.pageCount;
    changed = true;
  }

  if ((!existing.authorDetails || existing.authorDetails.length === 0) && incoming.authorDetails?.length > 0) {
    updates.authorDetails = incoming.authorDetails;
    changed = true;
  }

  // Merge array sets
  const mergeArray = (field) => {
    const cur = Array.isArray(existing[field]) ? existing[field] : [];
    const inc = Array.isArray(incoming[field]) ? incoming[field] : [];
    const merged = Array.from(new Set([...cur, ...inc].filter(Boolean)));
    if (merged.length > cur.length) {
      updates[field] = merged;
      changed = true;
    }
  };

  mergeArray('categories');
  mergeArray('subjects');
  mergeArray('tags');
  mergeArray('languages');
  mergeArray('sourceProviders');

  // Merge identifiers object
  const mergedIds = { ...(existing.identifiers ? existing.identifiers.toObject?.() || existing.identifiers : {}) };
  let idChanged = false;
  for (const [k, v] of Object.entries(incoming.identifiers || {})) {
    if (v && !mergedIds[k]) {
      mergedIds[k] = v;
      idChanged = true;
    }
  }
  if (idChanged) {
    updates.identifiers = mergedIds;
    changed = true;
  }

  // Merge sources list
  const existingSources = Array.isArray(existing.sources) ? existing.sources.map((s) => s.toObject?.() || s) : [];
  for (const src of incoming.sources || []) {
    if (!existingSources.some((e) => e.provider === src.provider && e.externalId === src.externalId)) {
      existingSources.push(src);
      changed = true;
    }
  }
  if (changed && existingSources.length > 0) {
    updates.sources = existingSources;
  }

  // Merge formats list by URL
  const existingFormats = Array.isArray(existing.formats) ? existing.formats.map((f) => f.toObject?.() || f) : [];
  let formatsChanged = false;
  for (const fmt of incoming.formats || []) {
    if (fmt.url && !existingFormats.some((ef) => ef.url === fmt.url)) {
      existingFormats.push(fmt);
      formatsChanged = true;
    }
  }
  if (formatsChanged) {
    updates.formats = existingFormats;
    changed = true;
  }

  // Upgrade access permissions only if incoming is strictly stronger/more open
  const curRank = ACCESS_RANK[existing.accessType] || 0;
  const incRank = ACCESS_RANK[incoming.accessType] || 0;
  if (incRank > curRank) {
    updates.accessType = incoming.accessType;
    updates.copyrightStatus = incoming.copyrightStatus;
    updates.license = incoming.license || existing.license;
    updates.licenseUrl = incoming.licenseUrl || existing.licenseUrl;
    updates.rightsEvidenceUrl = incoming.rightsEvidenceUrl || existing.rightsEvidenceUrl;
    updates.permittedTerritories = incoming.permittedTerritories;
    updates.rightsVerifiedAt = incoming.rightsVerifiedAt || new Date();
    updates.isFree = incoming.isFree;
    updates.isReadable = incoming.isReadable || existing.isReadable;
    updates.isDownloadable = incoming.isDownloadable || existing.isDownloadable;
    if (incoming.readUrl) updates.readUrl = incoming.readUrl;
    changed = true;
  } else {
    if (!existing.readUrl && incoming.readUrl && existing.isReadable) {
      updates.readUrl = incoming.readUrl;
      changed = true;
    }
    if (!existing.isDownloadable && incoming.isDownloadable && existing.isFree) {
      updates.isDownloadable = true;
      changed = true;
    }
  }

  if (incoming.sourceDownloadCount > (existing.sourceDownloadCount || 0)) {
    updates.sourceDownloadCount = incoming.sourceDownloadCount;
    changed = true;
  }

  updates.lastSyncedAt = new Date();
  return { updates, changed };
};

/**
 * Idempotently inserts or merges a normalized book candidate into MongoDB Atlas.
 */
const upsertCatalogBook = async (candidate, options = {}) => {
  const { totalCopies = 0, shelfLocation = 'Digital Collection' } = options;

  const existing = await findExistingBook(candidate);
  if (existing) {
    const { updates, changed } = mergeBookFields(existing, candidate);
    if (changed) {
      await Book.findByIdAndUpdate(existing._id, { $set: updates });
      return { status: 'updated', book: existing };
    }
    return { status: 'duplicate', book: existing };
  }

  const bookId = await Counter.getNextSequence('bookId', 'LIB-BK', 4);
  const initialCopies = parseInt(totalCopies, 10) || 0;

  try {
    const created = await Book.create({
      ...candidate,
      bookId,
      totalCopies: initialCopies,
      availableCopies: initialCopies,
      borrowedCopies: 0,
      shelfLocation,
      bookStatus: initialCopies > 0 || candidate.isReadable ? 'Available' : 'Out of Stock'
    });
    return { status: 'inserted', book: created };
  } catch (err) {
    if (err.code === 11000) {
      const retryExisting = await findExistingBook(candidate);
      if (retryExisting) {
        const { updates, changed } = mergeBookFields(retryExisting, candidate);
        if (changed) {
          await Book.findByIdAndUpdate(retryExisting._id, { $set: updates });
          return { status: 'updated', book: retryExisting };
        }
        return { status: 'duplicate', book: retryExisting };
      }
      return { status: 'duplicate', book: null };
    }
    throw err;
  }
};

module.exports = {
  matchesTitleAndAuthor,
  findExistingBook,
  mergeBookFields,
  upsertCatalogBook
};
