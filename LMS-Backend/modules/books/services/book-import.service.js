const Category = require('../../../models/Category');
const Book = require('../../../models/Book');
const BookImportJob = require('../../../models/BookImportJob');
const ActivityLog = require('../../../models/ActivityLog');
const providers = require('../providers');
const {
  TARGET_CATEGORIES,
  validateBookCandidate,
  isExcludedAcademicOrTechnical
} = require('./book-validation.service');
const { normalizeBookPayload } = require('./book-normalization.service');
const { upsertCatalogBook } = require('./book-deduplication.service');

const CATEGORY_ICONS = {
  'Love & Romance': 'Heart',
  'Heartbreak & Breakup': 'HeartCrack',
  'Unrequited Love': 'HeartHandshake',
  'First Love': 'Sparkles',
  'Lost Love': 'Feather',
  'Second Chance Romance': 'RefreshCw',
  'Long-Distance Relationships': 'Mail',
  'Emotional Fiction': 'BookOpen',
  'Tragic Romance': 'Droplets',
  'Philosophical Fiction': 'Compass',
  'Psychological Fiction': 'Eye',
  'Loneliness & Isolation': 'Moon',
  'Friendship': 'Users',
  'Family & Relationships': 'Home',
  'Life Stories': 'BookMarked',
  'Self-Discovery Stories': 'Sun',
  'Healing & Hope': 'Sprout',
  'Sacrifice & Humanity': 'HandHeart',
  'Meaningful Short Stories': 'FileText',
  'Classic Romantic Novels': 'Library',
  'Contemporary Fiction': 'Book',
  'Inspirational Fiction': 'Award',
  'Coming-of-Age Stories': 'Smile',
  'Mystery & Thriller': 'Search',
  'Adventure Fiction': 'Map',
  'Fantasy Fiction': 'Wand2'
};

// Priority curated English storytelling titles (Section 6)
const PRIORITY_STORYTELLING_TITLES = [
  // Love & Romance
  'Pride and Prejudice', 'Persuasion', 'Sense and Sensibility', 'Emma', 'Mansfield Park',
  'Jane Eyre', 'Villette', 'Agnes Grey', 'The Tenant of Wildfell Hall',
  'North and South', 'Wives and Daughters', 'A Room with a View', 'Howards End',
  'The Enchanted April', 'The Blue Castle', 'The Scarlet Pimpernel',
  // Heartbreak & Lost Love
  'White Nights', 'The Sorrows of Young Werther', 'Wuthering Heights', 'Anna Karenina',
  'First Love', 'Spring Torrents', 'The Lady with the Dog', 'The Age of Innocence',
  'The House of Mirth', 'Ethan Frome', 'The Great Gatsby', 'The Beautiful and Damned',
  'The Awakening', 'The Story of an Hour', "Tess of the d'Urbervilles", 'Jude the Obscure',
  'The Return of the Native', 'The Mayor of Casterbridge',
  // Philosophical Fiction
  'Siddhartha', 'The Death of Ivan Ilyich', 'The Dream of a Ridiculous Man',
  'Notes from Underground', 'The Brothers Karamazov', 'Crime and Punishment',
  'The Idiot', 'The Picture of Dorian Gray', 'Candide', 'The Time Machine',
  'The Invisible Man', 'The Island of Doctor Moreau', 'The Man Who Was Thursday',
  'The Napoleon of Notting Hill',
  // Emotional & Meaningful Life Stories
  'The Happy Prince', 'The Nightingale and the Rose', 'The Selfish Giant',
  'The Devoted Friend', 'The Gift of the Magi', 'The Last Leaf',
  'The Cop and the Anthem', 'What Men Live By', 'How Much Land Does a Man Need',
  'The Three Questions', 'A Christmas Carol', 'Great Expectations',
  'A Tale of Two Cities', 'Little Women', 'Good Wives', 'Little Men',
  'Anne of Green Gables', 'Anne of Avonlea', 'The Secret Garden',
  'A Little Princess', 'The Necklace', 'The Bet', 'The Darling',
  'The Kiss', 'The Overcoat', 'The Yellow Wallpaper'
];

// Curated English storytelling works verified on English Wikisource
const ENGLISH_WIKISOURCE_TITLES = [
  'The Gift of the Magi',
  'The Last Leaf',
  'The Cop and the Anthem',
  'The Happy Prince and Other Tales',
  'The Nightingale and the Rose',
  'The Selfish Giant',
  'The Story of an Hour',
  'The Yellow Wallpaper',
  'The Necklace',
  'What Men Live By',
  'The Three Questions',
  'How Much Land Does a Man Need?',
  'The Bet (Chekhov)',
  'The Lady with the Dog'
];

// Discovery batches tailored to English emotional, romantic, philosophical, psychological & life storytelling
const STORYTELLING_DISCOVERY_QUERIES = [
  {
    targetCategory: 'Love & Romance',
    topic: 'romance',
    subjects: ['love stories', 'romance', 'courtship', 'marriage', 'man-woman relationships', 'romantic']
  },
  {
    targetCategory: 'Classic Romantic Novels',
    topic: 'love stories',
    subjects: ['domestic fiction', 'victorian fiction', 'courtship -- fiction', 'jane austen', 'bronte']
  },
  {
    targetCategory: 'Heartbreak & Breakup',
    topic: 'marriage',
    subjects: ['adultery -- fiction', 'divorce -- fiction', 'separated people', 'marital conflict', 'rejected', 'sorrow', 'heartbreak']
  },
  {
    targetCategory: 'Lost Love',
    topic: 'tragedy',
    subjects: ['loss (psychology)', 'bereavement -- fiction', 'widows -- fiction', 'lost love', 'tragic']
  },
  {
    targetCategory: 'Unrequited Love',
    topic: 'unrequited love',
    subjects: ['unrequited love', 'triangles (interpersonal relations)', 'love triangles', 'jealousy -- fiction']
  },
  {
    targetCategory: 'First Love',
    topic: 'young women',
    subjects: ['first love', 'young women -- fiction', 'young men -- fiction', 'youth -- fiction']
  },
  {
    targetCategory: 'Emotional Fiction',
    topic: 'fiction',
    subjects: ['interpersonal relations -- fiction', 'human', 'social life and customs -- fiction', 'moral conditions']
  },
  {
    targetCategory: 'Philosophical Fiction',
    topic: 'philosophical fiction',
    subjects: ['philosophical fiction', 'allegories', 'utopias -- fiction', 'ethics -- fiction', 'didactic fiction']
  },
  {
    targetCategory: 'Psychological Fiction',
    topic: 'psychological fiction',
    subjects: ['psychological fiction', 'guilt -- fiction', 'mental illness -- fiction', 'conscience', 'obsession']
  },
  {
    targetCategory: 'Loneliness & Isolation',
    topic: 'solitude',
    subjects: ['solitude -- fiction', 'loneliness', 'isolation', 'hermits', 'shipwrecks', 'castaways']
  },
  {
    targetCategory: 'Friendship',
    topic: 'friendship',
    subjects: ['friendship', 'female friendship', 'male friendship', 'companionship']
  },
  {
    targetCategory: 'Family & Relationships',
    topic: 'family',
    subjects: ['family -- fiction', 'mothers and daughters', 'fathers and sons', 'sisters -- fiction', 'brothers -- fiction', 'orphans -- fiction']
  },
  {
    targetCategory: 'Life Stories',
    topic: 'autobiography',
    subjects: ['autobiographies', 'memoir', 'diaries', 'personal narratives']
  },
  {
    targetCategory: 'Coming-of-Age Stories',
    topic: 'bildungsroman',
    subjects: ['bildungsromans', 'coming of age', 'boarding schools -- fiction', 'growing up']
  },
  {
    targetCategory: 'Healing & Hope',
    topic: 'conduct of life',
    subjects: ['kindness', 'charity -- fiction', 'redemption', 'hope', 'courage -- fiction']
  },
  {
    targetCategory: 'Meaningful Short Stories',
    topic: 'short stories',
    subjects: ['short stories', 'fables', 'christmas stories', 'parables']
  }
];

let categoryMapCache = null;

/**
 * Ensures all 26 English storytelling categories exist in MongoDB and returns a name -> _id map.
 */
const ensureTargetCategories = async () => {
  if (categoryMapCache) return categoryMapCache;

  const map = new Map();
  for (const name of TARGET_CATEGORIES) {
    let cat = await Category.findOne({ name });
    if (!cat) {
      cat = await Category.create({
        name,
        description: `Open-access English ${name} storytelling collection`,
        icon: CATEGORY_ICONS[name] || 'BookOpen'
      });
    }
    map.set(name, cat._id);
  }
  categoryMapCache = map;
  return map;
};

const clearCategoryMapCache = () => {
  categoryMapCache = null;
};

/**
 * Processes a batch of raw provider books through strict English-only validation,
 * normalization, category linking, and deduplicated MongoDB upsert.
 */
const processCandidateBatch = async (rawCandidates, stats, job = null) => {
  const categoryMap = await ensureTargetCategories();
  const countMetric = () => (stats.countNewOnly ? stats.inserted : stats.inserted + stats.updated);

  if (job) {
    const check = await BookImportJob.findOne({ jobId: job.jobId }).select('cancelled').lean();
    if (check?.cancelled) return { cancelled: true };
  }

  for (const raw of rawCandidates) {
    if (countMetric() >= stats.target) break;

    try {
      const normalized = normalizeBookPayload(raw);
      const validation = validateBookCandidate(normalized);

      if (!validation.valid) {
        if (validation.reason.includes('URL')) stats.invalidUrlCount++;
        else stats.filteredOutCount++;
        continue;
      }

      normalized.formats = validation.validFormats;
      normalized.accessType = validation.rights.accessType;
      normalized.copyrightStatus = validation.rights.copyrightStatus;
      normalized.permittedTerritories = validation.rights.permittedTerritories;
      normalized.isFree = validation.rights.isFree;
      normalized.isReadable = validation.rights.isReadable;
      normalized.isDownloadable = validation.rights.isDownloadable;
      normalized.rightsVerifiedAt = validation.rights.rightsVerifiedAt;
      normalized.language = 'en';
      normalized.languages = ['en'];
      normalized.isPublished = true;

      if (!stats.allowPreviewOnly && !normalized.isReadable) {
        stats.filteredOutCount++;
        continue;
      }

      const catId = categoryMap.get(normalized.categoryName);
      if (catId) normalized.category = catId;

      const res = await upsertCatalogBook(normalized, { totalCopies: 0, shelfLocation: 'Digital Collection' });
      if (res.status === 'inserted') {
        stats.inserted++;
        stats.providerCounts[normalized.source] = (stats.providerCounts[normalized.source] || 0) + 1;
        if (stats.insertedBooks) {
          stats.insertedBooks.push({
            bookId: res.book.bookId,
            title: res.book.title,
            author: res.book.author,
            categoryName: res.book.categoryName,
            source: res.book.source,
            sourceUrl: res.book.sourceUrl,
            readUrl: res.book.readUrl,
            formats: (res.book.formats || []).map((f) => f.type),
            accessType: res.book.accessType,
            copyrightStatus: res.book.copyrightStatus
          });
        }
      } else if (res.status === 'updated') {
        stats.updated++;
      } else {
        stats.duplicate++;
      }
    } catch (err) {
      stats.failed++;
      stats.errors.push({
        provider: raw?.source || 'unknown',
        bookTitle: raw?.title || 'Unknown',
        sourceUrl: raw?.sourceUrl || '',
        error: err.message
      });
      stats.failedCandidates.push({
        provider: raw?.source || 'unknown',
        externalId: raw?.sourceId || '',
        title: raw?.title || 'Unknown',
        payload: raw,
        error: err.message
      });
    }
  }

  return { cancelled: false };
};

const isCatalogRowPdEligible = (row, currentYear = 2026) => {
  if (!row || row.language !== 'en') return false;
  if (!row.authorsRaw) return false;

  // Exclude academic/reference/textbook titles early before OPDS fetch
  const academicCheck = isExcludedAcademicOrTechnical({
    title: row.title,
    subjects: row.subjects,
    categories: row.bookshelves,
    authors: [row.authorsRaw]
  });
  if (academicCheck.excluded) return false;

  // Check author death years in pg_catalog string (all authors must have died > 70 years ago)
  const entries = row.authorsRaw.split(';').map((s) => s.trim()).filter(Boolean);
  if (entries.length === 0) return false;
  for (const entry of entries) {
    const m = entry.match(/,\s*(\d{3,4})?\s*-\s*(\d{3,4})?\s*$/);
    if (!m || !m[2]) return false;
    const deathYear = parseInt(m[2], 10);
    if (!deathYear || currentYear - deathYear <= 70) return false;
  }

  return true;
};

/**
 * Discovers and imports unique verified English storytelling books across open-access sources.
 */
const runOpenAccessImport = async (options = {}) => {
  const {
    target = parseInt(process.env.BOOK_IMPORT_TARGET || '500', 10),
    selectedProviders = ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
    category = 'all',
    query = '',
    countNewOnly = false,
    job = null
  } = options;

  const stats = {
    target,
    countNewOnly,
    inserted: 0,
    updated: 0,
    duplicate: 0,
    filteredOutCount: 0,
    invalidUrlCount: 0,
    failed: 0,
    allowPreviewOnly: false,
    providerCounts: {},
    insertedBooks: [],
    errors: [],
    failedCandidates: []
  };

  const countMetric = () => (stats.countNewOnly ? stats.inserted : stats.inserted + stats.updated);

  const updateJobProgress = async (stage) => {
    if (!job) return;
    job.currentStage = stage;
    job.insertedCount = stats.inserted;
    job.updatedCount = stats.updated;
    job.duplicateCount = stats.duplicate;
    job.skippedCount = stats.duplicate;
    job.filteredOutCount = stats.filteredOutCount;
    job.invalidUrlCount = stats.invalidUrlCount;
    job.failedCount = stats.failed;
    job.totalFetched = stats.inserted + stats.updated + stats.duplicate + stats.filteredOutCount + stats.failed;
    job.providerBreakdown = stats.providerCounts;
    if (stats.errors.length > 0) {
      job.errorLogs = stats.errors.slice(-50);
    }
    if (stats.failedCandidates.length > 0) {
      job.failedCandidates = stats.failedCandidates.slice(-50);
    }
    await job.save();
  };

  const useProvider = (name) => selectedProviders.includes('all') || selectedProviders.includes(name);

  // Stage 1: Gutendex API (English-only storytelling topics)
  if (useProvider('gutendex') && countMetric() < target) {
    await updateJobProgress('Fetching English storytelling titles from Gutendex API...');
    try {
      const topics = query
        ? [undefined]
        : (category !== 'all' ? [category.toLowerCase()] : ['romance']);
      for (const topic of topics.slice(0, 1)) {
        if (countMetric() >= target) break;
        const gx = await providers.gutendex.fetchBooks({
          topic,
          search: query || undefined,
          languages: 'en',
          copyright: 'false',
          maxPages: 1,
          timeout: 4500
        });
        if (gx.books.length > 0) {
          const res = await processCandidateBatch(gx.books, stats, job);
          if (res.cancelled) return stats;
        }
      }
    } catch (err) {
      stats.errors.push({
        provider: 'gutendex',
        bookTitle: 'Provider Query',
        error: `Gutendex timed out or unavailable (${err.message}); continuing with official Project Gutenberg catalog.`
      });
    }
  }

  // Stage 2: Project Gutenberg Official Catalog + OPDS (English-only storytelling)
  if (useProvider('gutenberg') && countMetric() < target) {
    await updateJobProgress('Scanning Project Gutenberg catalog for eligible English storytelling books...');
    try {
      const catalog = await providers.gutenberg.loadOfficialCatalog();
      const existingRows = await Book.find({ 'identifiers.gutenbergId': { $gt: '' } })
        .select('identifiers.gutenbergId')
        .lean();
      const existingGutenbergIds = new Set(existingRows.map((r) => String(r.identifiers?.gutenbergId || '')));

      const matchedRows = [];
      const seenIds = new Set();

      if (query) {
        const qLower = query.toLowerCase();
        for (const row of catalog) {
          if (!isCatalogRowPdEligible(row) || seenIds.has(row.gutenbergId)) continue;
          const hay = `${row.title} ${row.authorsRaw} ${row.subjects.join(' ')} ${row.bookshelves.join(' ')}`.toLowerCase();
          if (hay.includes(qLower)) {
            seenIds.add(row.gutenbergId);
            matchedRows.push(row);
          }
          if (matchedRows.length >= target + 80) break;
        }
      } else {
        // 2a. Priority Storytelling Titles (Section 6)
        if (category === 'all') {
          for (const titleTarget of PRIORITY_STORYTELLING_TITLES) {
            const targetLower = titleTarget.toLowerCase();
            const match = catalog.find(
              (r) =>
                isCatalogRowPdEligible(r) &&
                !seenIds.has(r.gutenbergId) &&
                !existingGutenbergIds.has(r.gutenbergId) &&
                r.title.toLowerCase().includes(targetLower)
            );
            if (match) {
              seenIds.add(match.gutenbergId);
              matchedRows.push(match);
            }
          }
        }

        // 2b. Storytelling category discovery across Love, Heartbreak, Philosophical, Psychological, Life Stories, Short Stories
        const discoveryBatches = category !== 'all'
          ? STORYTELLING_DISCOVERY_QUERIES.filter((d) => d.targetCategory === category)
          : STORYTELLING_DISCOVERY_QUERIES;

        const effectiveBatches = discoveryBatches.length > 0
          ? discoveryBatches
          : [{ targetCategory: category, subjects: [category.toLowerCase()] }];

        const maxNeeded = target + 250;
        const perTopicCap = category !== 'all' ? maxNeeded : Math.max(40, Math.ceil(maxNeeded / effectiveBatches.length) + 15);

        // Pass 1: Specific emotional/thematic subjects
        for (const disc of effectiveBatches) {
          if (matchedRows.length >= maxNeeded) break;
          let topicCount = 0;
          for (const row of catalog) {
            if (existingGutenbergIds.has(row.gutenbergId) || seenIds.has(row.gutenbergId)) continue;
            if (!isCatalogRowPdEligible(row)) continue;

            const subHay = `${row.subjects.join(' ')} ${row.bookshelves.join(' ')} ${row.title}`.toLowerCase();
            if (disc.subjects.some((kw) => subHay.includes(kw))) {
              seenIds.add(row.gutenbergId);
              matchedRows.push(row);
              topicCount++;
              if (topicCount >= perTopicCap || matchedRows.length >= maxNeeded) break;
            }
          }
        }

        // Pass 2: Broader verified English Fiction / Stories / Novels if still under target
        if (matchedRows.length < maxNeeded && category === 'all') {
          for (const row of catalog) {
            if (existingGutenbergIds.has(row.gutenbergId) || seenIds.has(row.gutenbergId)) continue;
            if (!isCatalogRowPdEligible(row)) continue;
            const subHay = `${row.subjects.join(' ')} ${row.bookshelves.join(' ')}`.toLowerCase();
            if (/\b(fiction|short stories|novel|romance|tales|fables)\b/i.test(subHay)) {
              seenIds.add(row.gutenbergId);
              matchedRows.push(row);
              if (matchedRows.length >= maxNeeded) break;
            }
          }
        }
      }

      const batchSize = 25;
      for (let i = 0; i < matchedRows.length && countMetric() < target; i += batchSize) {
        const chunk = matchedRows.slice(i, i + batchSize);
        await updateJobProgress(`Importing from Project Gutenberg (${countMetric()}/${target})...`);

        const opdsBooks = await Promise.all(
          chunk.map((row) =>
            providers.gutenberg.fetchBookOpdsRecord(row.gutenbergId, row).catch((err) => {
              stats.errors.push({
                provider: 'gutenberg',
                bookTitle: row.title,
                error: err.message
              });
              return null;
            })
          )
        );
        const res = await processCandidateBatch(opdsBooks.filter(Boolean), stats, job);
        if (res.cancelled) return stats;
      }
    } catch (err) {
      stats.errors.push({
        provider: 'gutenberg',
        bookTitle: 'Official Catalog',
        error: err.message
      });
    }
  }

  // Stage 3: Standard Ebooks Public Atom Feed (English curated editions)
  if (useProvider('standard_ebooks') && countMetric() < target) {
    await updateJobProgress('Fetching curated English editions from Standard Ebooks...');
    try {
      const se = await providers.standard_ebooks.fetchBooks({ query });
      if (se.books.length > 0) {
        const res = await processCandidateBatch(se.books, stats, job);
        if (res.cancelled) return stats;
      }
    } catch (err) {
      stats.errors.push({ provider: 'standard_ebooks', bookTitle: 'Atom Feed', error: err.message });
    }
  }

  // Stage 4: English Wikisource ONLY (Curated English short stories & classics)
  if (useProvider('wikisource') && countMetric() < target) {
    await updateJobProgress('Fetching open-license English stories from English Wikisource...');
    try {
      if (!query && (category === 'all' || category === 'Meaningful Short Stories' || category === 'Emotional Fiction')) {
        const directEn = await providers.wikisource.fetchByTitles('en', ENGLISH_WIKISOURCE_TITLES);
        const res = await processCandidateBatch(directEn, stats, job);
        if (res.cancelled) return stats;
      }

      const enQueries = query ? [query] : ['short stories romance', 'emotional short stories', 'love story'];
      for (const eq of enQueries) {
        if (countMetric() >= target) break;
        const wsEn = await providers.wikisource.fetchBooks({ query: eq, language: 'en', limit: 15 });
        const res = await processCandidateBatch(wsEn.books, stats, job);
        if (res.cancelled) return stats;
      }
    } catch (err) {
      stats.errors.push({ provider: 'wikisource', bookTitle: 'English Wikisource', error: err.message });
    }
  }

  // Stage 5: Internet Archive (Pre-1929 verified English storytelling ONLY)
  if (useProvider('internet_archive') && countMetric() < target) {
    await updateJobProgress('Importing verified pre-1929 English stories from Internet Archive...');
    try {
      const iaQueries = query
        ? [`title:(${query})`]
        : [
            'subject:romance',
            'subject:"short stories"',
            'subject:fiction'
          ];

      for (const iq of iaQueries) {
        if (countMetric() >= target) break;
        const iaRes = await providers.internet_archive.fetchBooks({
          query: iq,
          language: 'eng',
          rows: 20,
          page: 1
        });
        const res = await processCandidateBatch(iaRes.books, stats, job);
        if (res.cancelled) return stats;
      }
    } catch (err) {
      stats.errors.push({ provider: 'internet_archive', bookTitle: 'Archive Search', error: err.message });
    }
  }

  // Stage 6: Open Library & Google Books Enrichment (metadata + authorized previews)
  if ((useProvider('open_library') || useProvider('google_books')) && query) {
    await updateJobProgress('Enriching catalog metadata via Open Library & Google Books...');
    stats.allowPreviewOnly = true;
    if (useProvider('open_library')) {
      const ol = await providers.open_library.fetchBooks({ query: `${query} language:eng`, limit: 15 });
      await processCandidateBatch(ol.books, stats, job);
    }
    if (useProvider('google_books')) {
      const gb = await providers.google_books.fetchBooks({ query, maxResults: 15, langRestrict: 'en' });
      await processCandidateBatch(gb.books, stats, job);
    }
    stats.allowPreviewOnly = false;
  }

  await updateJobProgress('Completed');
  return stats;
};

/**
 * Executes a queued BookImportJob in the background.
 */
const runImportJob = async (jobId) => {
  const job = await BookImportJob.findOne({ jobId });
  if (!job) return;

  job.status = 'in_progress';
  job.startedAt = new Date();
  await job.save();

  try {
    const stats = await runOpenAccessImport({
      target: job.totalRequested || 100,
      selectedProviders: job.providers && job.providers.length > 0 ? job.providers : ['all'],
      category: job.category || 'all',
      query: job.query || '',
      countNewOnly: true,
      job
    });

    const latest = await BookImportJob.findOne({ jobId });
    if (latest?.cancelled) {
      latest.status = 'cancelled';
      latest.completedAt = new Date();
      await latest.save();
      return;
    }

    job.status = 'completed';
    job.completedAt = new Date();
    job.currentStage = 'Completed';
    await job.save();

    await ActivityLog.create({
      user: job.initiatedBy,
      userName: job.initiatedByName || 'System Admin',
      userRole: 'admin',
      action: 'BULK_IMPORT_COMPLETED',
      details: `English storytelling import ${jobId}: inserted ${stats.inserted}, updated ${stats.updated}, duplicates skipped ${stats.duplicate}, failed ${stats.failed}.`
    });
  } catch (err) {
    job.status = 'failed';
    job.currentStage = 'Failed';
    job.completedAt = new Date();
    job.errorLogs.push({ provider: 'engine', bookTitle: 'Import Job', error: err.message });
    await job.save();
  }
};

/**
 * Retries failed candidates stored in recent import jobs under strict English-only rules.
 */
const retryFailedImports = async (initiatedBy = null, initiatedByName = 'System Admin') => {
  const jobsWithFailures = await BookImportJob.find({
    'failedCandidates.0': { $exists: true }
  })
    .sort({ createdAt: -1 })
    .limit(5);

  const candidates = [];
  for (const j of jobsWithFailures) {
    for (const fc of j.failedCandidates || []) {
      if (fc.payload) candidates.push(fc.payload);
    }
  }

  const stats = {
    target: candidates.length,
    inserted: 0,
    updated: 0,
    duplicate: 0,
    filteredOutCount: 0,
    invalidUrlCount: 0,
    failed: 0,
    allowPreviewOnly: false,
    providerCounts: {},
    errors: [],
    failedCandidates: []
  };

  if (candidates.length > 0) {
    await processCandidateBatch(candidates, stats, null);
  }

  await ActivityLog.create({
    user: initiatedBy,
    userName: initiatedByName,
    userRole: 'admin',
    action: 'RETRY_FAILED_IMPORTS',
    details: `Retried ${candidates.length} failed imports: inserted ${stats.inserted}, updated ${stats.updated}, failed ${stats.failed}.`
  });

  return stats;
};

/**
 * Wrapper for single book upsert from external discovery (enforces English-only & storytelling validation).
 */
const upsertBookRecord = async (rawData, options = {}) => {
  const categoryMap = await ensureTargetCategories();
  const normalized = normalizeBookPayload(rawData);
  const validation = validateBookCandidate(normalized);
  if (!validation.valid) {
    throw new Error(validation.reason || 'Book did not pass English storytelling validation');
  }
  const catId = categoryMap.get(normalized.categoryName);
  if (catId) normalized.category = catId;
  return upsertCatalogBook(normalized, options);
};

module.exports = {
  PRIORITY_STORYTELLING_TITLES,
  ENGLISH_WIKISOURCE_TITLES,
  STORYTELLING_DISCOVERY_QUERIES,
  ensureTargetCategories,
  clearCategoryMapCache,
  processCandidateBatch,
  runOpenAccessImport,
  runImportJob,
  retryFailedImports,
  upsertBookRecord
};
