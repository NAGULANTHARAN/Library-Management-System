const axios = require('axios');
const mongoose = require('mongoose');
const sanitizeHtml = require('sanitize-html');
const Book = require('../models/Book');
const Category = require('../models/Category');
const ReadingProgress = require('../models/ReadingProgress');
const DownloadEvent = require('../models/DownloadEvent');
const { isApprovedProviderUrl } = require('../modules/books/services/book-validation.service');

const SAFE_READ_ACCESS_TYPES = ['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'];
const USER_AGENT = 'AthenaeumLMS/2.0 (OpenAccessDigitalLibrary; contact: admin@library.com)';

const findBookFlexible = async (id) => {
  if (!id) return null;
  if (id.startsWith('LIB-BK-')) {
    return Book.findOne({ bookId: id }).populate('category', 'name slug');
  }
  if (mongoose.Types.ObjectId.isValid(id)) {
    return Book.findById(id).populate('category', 'name slug');
  }
  return Book.findOne({ slug: id.toLowerCase() }).populate('category', 'name slug');
};

/**
 * Fetches an approved provider URL while validating every redirect hop against the allowlist (SSRF guard).
 */
const fetchApprovedUrl = async (initialUrl, responseType = 'arraybuffer', maxRedirects = 4) => {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (!isApprovedProviderUrl(currentUrl)) {
      throw new Error(`Blocked unapproved URL or redirect target: ${currentUrl}`);
    }

    const response = await axios.get(currentUrl, {
      responseType,
      timeout: 25000,
      maxRedirects: 0,
      validateStatus: (s) => s >= 200 && s < 400,
      headers: { 'User-Agent': USER_AGENT }
    });

    if (response.status >= 300 && response.status < 400 && response.headers.location) {
      const nextUrl = new URL(response.headers.location, currentUrl).toString();
      currentUrl = nextUrl;
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects from provider URL');
};

const cleanExternalHtml = (rawHtml) => {
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const bodyContent = bodyMatch ? bodyMatch[1] : rawHtml;

  return sanitizeHtml(bodyContent, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote',
      'pre', 'code', 'em', 'i', 'strong', 'b', 'u', 'sub', 'sup',
      'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'div', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td', 'figure', 'figcaption'
    ],
    allowedAttributes: {
      div: ['class'],
      span: ['class'],
      p: ['class'],
      h1: ['id'],
      h2: ['id'],
      h3: ['id']
    },
    disallowedTagsMode: 'discard'
  });
};

// @desc    Get distinct languages with counts
// @route   GET /api/books/languages
// @access  Public
const getBookLanguages = async (req, res, next) => {
  try {
    const langs = await Book.aggregate([
      { $match: { isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en' } },
      { $group: { _id: '$language', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: langs.map((l) => ({
        code: 'en',
        label: 'English',
        count: l.count
      }))
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get popular books sorted by downloads & views
// @route   GET /api/books/popular
// @access  Public
const getPopularBooks = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const books = await Book.find({ isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en' })
      .populate('category', 'name slug')
      .sort({ sourceDownloadCount: -1, downloads: -1, views: -1, createdAt: -1 })
      .limit(limit);

    res.status(200).json({ success: true, count: books.length, data: books });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recently added books
// @route   GET /api/books/recent
// @access  Public
const getRecentBooks = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const books = await Book.find({ isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en' })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({ success: true, count: books.length, data: books });
  } catch (error) {
    next(error);
  }
};

// @desc    Get verified free & fully readable open-access books
// @route   GET /api/books/free
// @access  Public
const getFreeBooks = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const skip = (page - 1) * limit;

    const filter = {
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en',
      isFree: true,
      isReadable: true,
      accessType: { $in: SAFE_READ_ACCESS_TYPES }
    };

    const [total, books] = await Promise.all([
      Book.countDocuments(filter),
      Book.find(filter)
        .populate('category', 'name slug')
        .sort({ sourceDownloadCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    res.status(200).json({
      success: true,
      count: books.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: books
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get curated English storytelling sections directly from MongoDB Atlas
// @route   GET /api/books/sections
// @access  Public
const getLibrarySections = async (req, res, next) => {
  try {
    const baseFilter = { isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en', isReadable: true };
    const fetchCat = (catList, limit = 8) =>
      Book.find({
        ...baseFilter,
        $or: [
          { categoryName: { $in: catList } },
          { categories: { $in: catList } }
        ]
      })
        .populate('category', 'name slug')
        .sort({ sourceDownloadCount: -1, createdAt: -1 })
        .limit(limit);

    const [
      popularBooks,
      discoverLoveStories,
      heartbreakLostLove,
      emotionalStories,
      storiesAboutLife,
      philosophicalFiction,
      loveLossHealing,
      friendshipRelationships,
      meaningfulShortStories,
      classicRomance,
      recentlyAdded
    ] = await Promise.all([
      Book.find(baseFilter).populate('category', 'name slug').sort({ sourceDownloadCount: -1, views: -1 }).limit(8),
      fetchCat(['Love & Romance', 'First Love', 'Second Chance Romance', 'Long-Distance Relationships'], 8),
      fetchCat(['Heartbreak & Breakup', 'Lost Love', 'Unrequited Love', 'Tragic Romance'], 8),
      fetchCat(['Emotional Fiction', 'Psychological Fiction', 'Loneliness & Isolation', 'Sacrifice & Humanity'], 8),
      fetchCat(['Life Stories', 'Family & Relationships', 'Self-Discovery Stories', 'Coming-of-Age Stories'], 8),
      fetchCat(['Philosophical Fiction', 'Psychological Fiction'], 8),
      fetchCat(['Healing & Hope', 'Inspirational Fiction', 'Sacrifice & Humanity'], 8),
      fetchCat(['Friendship', 'Family & Relationships'], 8),
      fetchCat(['Meaningful Short Stories'], 8),
      fetchCat(['Classic Romantic Novels', 'Love & Romance'], 8),
      Book.find(baseFilter).populate('category', 'name slug').sort({ createdAt: -1 }).limit(8)
    ]);

    res.status(200).json({
      success: true,
      data: {
        popularBooks,
        discoverLoveStories,
        heartbreakLostLove,
        emotionalStories,
        storiesAboutLife,
        philosophicalFiction,
        loveLossHealing,
        friendshipRelationships,
        meaningfulShortStories,
        classicRomance,
        recentlyAdded
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available verified formats for a book
// @route   GET /api/books/:id/formats
// @access  Public
const getBookFormats = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const canAccessFull = SAFE_READ_ACCESS_TYPES.includes(book.accessType) && book.isReadable;
    const formats = (book.formats || []).map((f) => ({
      type: f.type,
      mimeType: f.mimeType,
      fileSize: f.fileSize,
      canRead: canAccessFull && f.canRead,
      canDownload: canAccessFull && book.isDownloadable && f.canDownload,
      lastVerifiedAt: f.lastVerifiedAt
    }));

    res.status(200).json({
      success: true,
      data: {
        bookId: book.bookId,
        accessType: book.accessType,
        isReadable: book.isReadable,
        isDownloadable: book.isDownloadable,
        readUrl: canAccessFull ? book.readUrl : '',
        previewUrl: book.previewUrl || book.previewLink || '',
        formats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get related books
// @route   GET /api/books/:id/related
// @access  Public
const getRelatedBooks = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const limit = Math.min(parseInt(req.query.limit, 10) || 6, 20);
    const related = await Book.find({
      _id: { $ne: book._id },
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en',
      $or: [
        { categoryName: book.categoryName },
        ...(book.categories?.length ? [{ categories: { $in: book.categories } }] : []),
        { author: book.author }
      ]
    })
      .sort({ sourceDownloadCount: -1, createdAt: -1 })
      .limit(limit);

    res.status(200).json({ success: true, count: related.length, data: related });
  } catch (error) {
    next(error);
  }
};

// @desc    Get online reading info or safely proxy/sanitize approved reading content
// @route   GET /api/books/:id/read
// @access  Public (permissions strictly validated server-side)
const readBook = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    if (!SAFE_READ_ACCESS_TYPES.includes(book.accessType) || !book.isReadable) {
      return res.status(403).json({
        success: false,
        message: `Full online reading is not permitted for access type '${book.accessType}'.`,
        accessType: book.accessType,
        previewUrl: book.previewUrl || book.previewLink || book.sourceUrl || ''
      });
    }

    const requestedFormat = (req.query.format || '').toLowerCase();
    const shouldStream = req.query.stream === 'true';

    // Choose requested or preferred format
    const availableReadable = (book.formats || []).filter((f) => f.canRead && isApprovedProviderUrl(f.url));
    const selectedFormat = requestedFormat
      ? availableReadable.find((f) => f.type === requestedFormat)
      : availableReadable.find((f) => f.type === 'epub') ||
        availableReadable.find((f) => f.type === 'html') ||
        availableReadable.find((f) => f.type === 'pdf') ||
        availableReadable.find((f) => f.type === 'txt');

    if (!shouldStream) {
      await Book.updateOne({ _id: book._id }, { $inc: { views: 1 } });
      return res.status(200).json({
        success: true,
        data: {
          _id: book._id,
          bookId: book.bookId,
          title: book.title,
          author: book.author,
          language: book.language,
          accessType: book.accessType,
          license: book.license,
          licenseUrl: book.licenseUrl,
          source: book.source,
          sourceUrl: book.sourceUrl,
          readUrl: book.readUrl,
          formats: availableReadable.map((f) => ({
            type: f.type,
            mimeType: f.mimeType,
            canRead: f.canRead,
            canDownload: book.isDownloadable && f.canDownload,
            streamPath: `/api/books/${book._id}/read?stream=true&format=${f.type}`
          })),
          activeFormat: selectedFormat ? selectedFormat.type : 'external'
        }
      });
    }

    if (!selectedFormat) {
      return res.status(404).json({
        success: false,
        message: 'No readable format available for streaming on this book'
      });
    }

    if (selectedFormat.type === 'html') {
      const { response } = await fetchApprovedUrl(selectedFormat.url, 'text');
      let rawHtml = '';
      if (selectedFormat.url.includes('wikisource.org/w/api.php')) {
        const parsedJson = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
        rawHtml = parsedJson?.parse?.text?.['*'] || '';
      } else {
        rawHtml = typeof response.data === 'string' ? response.data : String(response.data || '');
      }
      const sanitizedHtml = cleanExternalHtml(rawHtml);
      return res.status(200).json({
        success: true,
        format: 'html',
        title: book.title,
        author: book.author,
        sourceUrl: book.sourceUrl,
        license: book.license,
        html: sanitizedHtml
      });
    }

    if (selectedFormat.type === 'txt') {
      const { response } = await fetchApprovedUrl(selectedFormat.url, 'text');
      const text = typeof response.data === 'string' ? response.data : String(response.data || '');
      return res.status(200).json({
        success: true,
        format: 'txt',
        title: book.title,
        author: book.author,
        sourceUrl: book.sourceUrl,
        license: book.license,
        text
      });
    }

    if (selectedFormat.type === 'epub' || selectedFormat.type === 'pdf') {
      const { response } = await fetchApprovedUrl(selectedFormat.url, 'stream');
      res.setHeader(
        'Content-Type',
        selectedFormat.type === 'epub' ? 'application/epub+zip' : 'application/pdf'
      );
      res.setHeader('Cache-Control', 'public, max-age=3600');
      response.data.pipe(res);
      return;
    }

    return res.status(400).json({ success: false, message: 'Unsupported reader format' });
  } catch (error) {
    next(error);
  }
};

// @desc    Download legally permitted eBook format
// @route   GET /api/books/:id/download?format=epub|pdf|txt
// @access  Public (permissions & URLs strictly validated server-side)
const downloadBook = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    if (!SAFE_READ_ACCESS_TYPES.includes(book.accessType) || !book.isDownloadable) {
      return res.status(403).json({
        success: false,
        message: `Downloads are disabled for this book (Access type: ${book.accessType}).`
      });
    }

    const reqFormat = (req.query.format || '').toLowerCase().trim();
    const downloadableFormats = (book.formats || []).filter(
      (f) => f.canDownload && isApprovedProviderUrl(f.url)
    );

    if (downloadableFormats.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No verified downloadable formats are available for this book.'
      });
    }

    const chosen = reqFormat
      ? downloadableFormats.find((f) => f.type === reqFormat)
      : downloadableFormats.find((f) => f.type === 'epub') ||
        downloadableFormats.find((f) => f.type === 'pdf') ||
        downloadableFormats.find((f) => f.type === 'txt');

    if (!chosen) {
      return res.status(400).json({
        success: false,
        message: `Requested format '${reqFormat}' is not available. Available formats: ${downloadableFormats.map((f) => f.type.toUpperCase()).join(', ')}`
      });
    }

    await Promise.all([
      Book.updateOne({ _id: book._id }, { $inc: { downloads: 1 } }),
      DownloadEvent.create({
        book: book._id,
        user: req.user ? req.user._id : undefined,
        format: chosen.type,
        sourceUrl: chosen.url,
        accessType: book.accessType,
        ipAddress: req.ip || ''
      })
    ]);

    if (req.query.redirect === 'true') {
      return res.redirect(302, chosen.url);
    }

    const safeSlug = (book.slug || book.title || 'ebook')
      .replace(/[^a-z0-9-_]/gi, '_')
      .slice(0, 60);
    const filename = `${safeSlug}.${chosen.type}`;
    const mimeMap = {
      epub: 'application/epub+zip',
      pdf: 'application/pdf',
      txt: 'text/plain; charset=utf-8'
    };

    const { response } = await fetchApprovedUrl(chosen.url, 'stream');
    res.setHeader('Content-Type', chosen.mimeType || mimeMap[chosen.type] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    response.data.pipe(res);
  } catch (error) {
    next(error);
  }
};

// @desc    Get authenticated user's reading progress & bookmarks for a book
// @route   GET /api/books/:id/progress
// @access  Private
const getReadingProgress = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const progress = await ReadingProgress.findOne({
      user: req.user._id,
      book: book._id
    });

    res.status(200).json({
      success: true,
      data: progress || null
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save or update reading progress & bookmarks in MongoDB Atlas
// @route   PUT /api/books/:id/progress
// @access  Private
const saveReadingProgress = async (req, res, next) => {
  try {
    const book = await findBookFlexible(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const {
      format,
      location,
      chapterTitle,
      currentPage,
      totalPages,
      percentage,
      bookmarks,
      readerSettings
    } = req.body;

    const updateFields = {
      lastReadAt: new Date()
    };
    if (format) updateFields.format = format;
    if (location !== undefined) updateFields.location = String(location);
    if (chapterTitle !== undefined) updateFields.chapterTitle = String(chapterTitle);
    if (currentPage !== undefined) updateFields.currentPage = Math.max(1, parseInt(currentPage, 10) || 1);
    if (totalPages !== undefined) updateFields.totalPages = Math.max(0, parseInt(totalPages, 10) || 0);
    if (percentage !== undefined) updateFields.percentage = Math.min(100, Math.max(0, Number(percentage) || 0));
    if (Array.isArray(bookmarks)) updateFields.bookmarks = bookmarks.slice(0, 50);
    if (readerSettings && typeof readerSettings === 'object') updateFields.readerSettings = readerSettings;

    const progress = await ReadingProgress.findOneAndUpdate(
      { user: req.user._id, book: book._id },
      { $set: updateFields },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      success: true,
      data: progress
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBookLanguages,
  getPopularBooks,
  getRecentBooks,
  getFreeBooks,
  getLibrarySections,
  getBookFormats,
  getRelatedBooks,
  readBook,
  downloadBook,
  getReadingProgress,
  saveReadingProgress
};
