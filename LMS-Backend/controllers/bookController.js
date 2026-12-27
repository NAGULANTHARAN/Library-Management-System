const mongoose = require('mongoose');
const Book = require('../models/Book');
const Category = require('../models/Category');
const Counter = require('../models/Counter');
const ActivityLog = require('../models/ActivityLog');
const BookImportJob = require('../models/BookImportJob');
const {
  runImportJob,
  upsertBookRecord
} = require('../modules/books/services/book-import.service');
const {
  fetchAndMergeExternalBooks
} = require('../services/bookImportService');
const { getOpenLibraryBookByIsbn } = require('../services/openLibraryService');
const { normalizeIsbn, mergeBookMetadata } = require('../utils/isbnDeduplication');

// @desc    Get all books with filtering, searching, sorting & pagination
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const skip = (page - 1) * limit;

    const query = {
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en'
    };

    // Search query across title, author, isbn, subjects
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: searchRegex },
        { author: searchRegex },
        { authors: searchRegex },
        { isbn: searchRegex },
        { isbn13: searchRegex },
        { bookId: searchRegex },
        { subjects: searchRegex }
      ];
    }

    // Category filter (supports ObjectId or category name)
    if (req.query.category && req.query.category !== 'all') {
      const catVal = req.query.category.trim();
      if (/^[a-f\d]{24}$/i.test(catVal)) {
        query.category = catVal;
      } else {
        const catRegex = new RegExp(`^${catVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        query.$and = query.$and || [];
        query.$and.push({
          $or: [{ categoryName: catRegex }, { categories: catRegex }]
        });
      }
    }

    // English-only enforcement on public catalog
    query.language = 'en';

    // Source provider filter
    if (req.query.source && req.query.source !== 'all') {
      const srcVal = req.query.source.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ source: srcVal }, { sourceProviders: srcVal }]
      });
    }

    // Access type filter
    if (req.query.accessType && req.query.accessType !== 'all') {
      query.accessType = req.query.accessType.trim();
    }

    // Downloadable / Readable filters
    if (req.query.downloadable === 'true') {
      query.isDownloadable = true;
    }
    if (req.query.readable === 'true') {
      query.isReadable = true;
    }

    // Availability filter (physical copies or open-access readable)
    if (req.query.availability === 'available') {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ availableCopies: { $gt: 0 } }, { isReadable: true }]
      });
    } else if (req.query.availability === 'unavailable') {
      query.availableCopies = { $lte: 0 };
      query.isReadable = { $ne: true };
    }

    // Author filter
    if (req.query.author) {
      query.author = new RegExp(req.query.author.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    // Sorting
    const sortBy = req.query.sortBy || 'year_desc';
    let sort = { publicationYear: -1, publishedDate: -1, createdAt: -1 };
    switch (sortBy) {
      case 'year_desc':
      case 'newest':
        sort = { publicationYear: -1, publishedDate: -1, createdAt: -1 };
        break;
      case 'year_asc':
        sort = { publicationYear: 1, publishedDate: 1, createdAt: 1 };
        break;
      case 'title_asc':
        sort = { title: 1 };
        break;
      case 'title_desc':
        sort = { title: -1 };
        break;
      case 'rating':
        sort = { averageRating: -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      case 'popular':
        sort = { sourceDownloadCount: -1, downloads: -1, views: -1, borrowedCopies: -1 };
        break;
      case 'downloads':
        sort = { downloads: -1, sourceDownloadCount: -1 };
        break;
      case 'recent':
      default:
        sort = { createdAt: -1 };
    }

    const total = await Book.countDocuments(query);
    let books;

    if (sortBy === 'year_asc') {
      const matchQuery = { ...query };
      if (typeof matchQuery.category === 'string' && mongoose.Types.ObjectId.isValid(matchQuery.category)) {
        matchQuery.category = new mongoose.Types.ObjectId(matchQuery.category);
      }
      const rawBooks = await Book.aggregate([
        { $match: matchQuery },
        {
          $addFields: {
            _sortYear: { $ifNull: ['$publicationYear', 99999] }
          }
        },
        { $sort: { _sortYear: 1, publishedDate: 1, title: 1 } },
        { $skip: skip },
        { $limit: limit }
      ]);
      books = await Book.populate(rawBooks, { path: 'category', select: 'name slug' });
    } else {
      books = await Book.find(query)
        .populate('category', 'name slug')
        .sort(sort)
        .skip(skip)
        .limit(limit);
    }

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

// @desc    Get single book details by ID or bookId
// @route   GET /api/books/:id
// @access  Public
const getBookById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let book;

    if (id.startsWith('LIB-BK-')) {
      book = await Book.findOne({ bookId: id }).populate('category', 'name slug');
    } else if (/^[a-f\d]{24}$/i.test(id)) {
      book = await Book.findById(id).populate('category', 'name slug');
    } else {
      book = await Book.findOne({ slug: id.toLowerCase() }).populate('category', 'name slug');
    }

    if (!book || book.isPublished === false || book.bookStatus === 'Archived') {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    await Book.updateOne({ _id: book._id }, { $inc: { views: 1 } });

    // Find related books from same English storytelling category or author
    const relatedBooks = await Book.find({
      _id: { $ne: book._id },
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en',
      $or: [
        { categoryName: book.categoryName },
        ...(book.category ? [{ category: book.category._id }] : []),
        { author: book.author }
      ]
    }).sort({ sourceDownloadCount: -1 }).limit(4);

    res.status(200).json({
      success: true,
      data: book,
      relatedBooks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Fast search endpoint for autocomplete or quick lookup
// @route   GET /api/books/search?q=
// @access  Public
const searchBooks = async (req, res, next) => {
  try {
    const q = req.query.q || '';
    if (!q.trim()) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    const books = await Book.find({
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en',
      $or: [
        { title: searchRegex },
        { author: searchRegex },
        { isbn: searchRegex },
        { isbn13: searchRegex },
        { bookId: searchRegex }
      ]
    })
      .limit(10)
      .select('bookId title author coverImage categoryName availableCopies totalCopies');

    res.status(200).json({
      success: true,
      count: books.length,
      data: books
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all distinct categories with book count
// @route   GET /api/books/categories
// @access  Public
const getBookCategories = async (req, res, next) => {
  try {
    const categories = await Book.aggregate([
      {
        $match: {
          isPublished: { $ne: false },
          bookStatus: { $ne: 'Archived' },
          language: 'en'
        }
      },
      {
        $group: {
          _id: '$categoryName',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: categories.map(c => ({ name: c._id || 'General', bookCount: c.count }))
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create / Add new book manually
// @route   POST /api/books
// @access  Private (Admin only)
const createBook = async (req, res, next) => {
  try {
    const {
      title,
      subtitle,
      author,
      isbn10,
      isbn13,
      isbn,
      publisher,
      publishedDate,
      category,
      categoryName,
      language,
      numberOfPages,
      description,
      coverImage,
      totalCopies,
      shelfLocation
    } = req.body;

    if (!title || !author) {
      return res.status(400).json({
        success: false,
        message: 'Book title and author are required'
      });
    }

    const { isbn10: norm10, isbn13: norm13, primaryIsbn } = normalizeIsbn(isbn || isbn13 || isbn10);

    // Check duplicate ISBN if provided
    if (primaryIsbn) {
      const duplicate = await Book.findOne({
        $or: [
          ...(norm13 ? [{ isbn13: norm13 }] : []),
          ...(norm10 ? [{ isbn10: norm10 }] : []),
          { isbn: primaryIsbn }
        ]
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `A book with ISBN ${primaryIsbn} already exists in the catalog (${duplicate.title})`
        });
      }
    }

    const bookId = await Counter.getNextSequence('bookId', 'LIB-BK', 4);
    const parsedTotal = parseInt(totalCopies, 10) || 1;

    const book = await Book.create({
      bookId,
      title,
      subtitle: subtitle || '',
      author,
      authors: [author],
      isbn10: norm10 || '',
      isbn13: norm13 || '',
      isbn: primaryIsbn || '',
      publisher: publisher || '',
      publishedDate: publishedDate || '',
      category: category || null,
      categoryName: categoryName || 'General',
      categories: [categoryName || 'General'],
      language: language || 'en',
      numberOfPages: parseInt(numberOfPages, 10) || 0,
      pageCount: parseInt(numberOfPages, 10) || 0,
      description: description || '',
      coverImage: coverImage || '',
      thumbnailImage: coverImage || '',
      totalCopies: parsedTotal,
      availableCopies: parsedTotal,
      borrowedCopies: 0,
      shelfLocation: shelfLocation || 'Shelf A-1',
      bookStatus: 'Available',
      sourceProviders: ['manual'],
      externalDataSource: 'manual'
    });

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'BOOK_CREATED',
      details: `Added new book: ${book.title} (${book.bookId})`
    });

    res.status(201).json({
      success: true,
      message: 'Book added successfully',
      data: book
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update book details
// @route   PUT /api/books/:id
// @access  Private (Admin only)
const updateBook = async (req, res, next) => {
  try {
    let book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const {
      title,
      subtitle,
      author,
      isbn10,
      isbn13,
      isbn,
      publisher,
      publishedDate,
      category,
      categoryName,
      language,
      numberOfPages,
      description,
      coverImage,
      totalCopies,
      shelfLocation,
      bookStatus
    } = req.body;

    if (totalCopies !== undefined) {
      const newTotal = parseInt(totalCopies, 10);
      const diff = newTotal - book.totalCopies;
      book.totalCopies = newTotal;
      book.availableCopies = Math.max(0, book.availableCopies + diff);
    }

    if (title) book.title = title;
    if (subtitle !== undefined) book.subtitle = subtitle;
    if (author) {
      book.author = author;
      book.authors = [author];
    }
    if (isbn10 !== undefined) book.isbn10 = isbn10;
    if (isbn13 !== undefined) book.isbn13 = isbn13;
    if (isbn !== undefined) book.isbn = isbn;
    if (publisher !== undefined) book.publisher = publisher;
    if (publishedDate !== undefined) book.publishedDate = publishedDate;
    if (category !== undefined) book.category = category || null;
    if (categoryName !== undefined) {
      book.categoryName = categoryName;
      book.categories = [categoryName];
    }
    if (language !== undefined) book.language = language;
    if (numberOfPages !== undefined) {
      book.numberOfPages = parseInt(numberOfPages, 10);
      book.pageCount = parseInt(numberOfPages, 10);
    }
    if (description !== undefined) book.description = description;
    if (coverImage !== undefined) {
      book.coverImage = coverImage;
      book.thumbnailImage = coverImage;
    }
    if (shelfLocation !== undefined) book.shelfLocation = shelfLocation;

    if (bookStatus) {
      book.bookStatus = bookStatus;
    } else {
      book.bookStatus = book.availableCopies > 0 ? 'Available' : 'Out of Stock';
    }

    await book.save();

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'BOOK_UPDATED',
      details: `Updated book: ${book.title} (${book.bookId})`
    });

    res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      data: book
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete or archive a book
// @route   DELETE /api/books/:id
// @access  Private (Admin only)
const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    if (book.borrowedCopies > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book with active borrowed copies. Please wait until all copies are returned.'
      });
    }

    await Book.findByIdAndDelete(req.params.id);

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'BOOK_DELETED',
      details: `Deleted book: ${book.title} (${book.bookId})`
    });

    res.status(200).json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Manual single book import by candidate payload (or single book save)
// @route   POST /api/books/import
// @access  Private (Admin only)
const importSingleBook = async (req, res, next) => {
  try {
    const {
      title,
      author,
      isbn,
      isbn10,
      isbn13,
      totalCopies = 3,
      shelfLocation = 'Shelf B-2'
    } = req.body;

    if (!title || !author) {
      return res.status(400).json({
        success: false,
        message: 'Title and author are required to import book'
      });
    }

    const result = await upsertBookRecord(req.body, {
      totalCopies: parseInt(totalCopies, 10) || 3,
      shelfLocation: shelfLocation || 'Shelf B-2'
    });

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'BOOK_IMPORTED',
      details: `Manual import for "${req.body.title}" (${result.status})`
    });

    res.status(200).json({
      success: true,
      message: `Book ${result.status} successfully`,
      data: result.book,
      status: result.status
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Import book specifically by ISBN from dual APIs
// @route   POST /api/books/import/isbn
// @access  Private (Admin only)
const importByIsbn = async (req, res, next) => {
  try {
    const { isbn, totalCopies = 3, shelfLocation = 'Shelf B-2' } = req.body;
    if (!isbn) {
      return res.status(400).json({ success: false, message: 'ISBN is required' });
    }

    const { primaryIsbn } = normalizeIsbn(isbn);
    if (!primaryIsbn) {
      return res.status(400).json({ success: false, message: 'Invalid ISBN provided' });
    }

    // Fetch book details from Open Library
    const olBook = await getOpenLibraryBookByIsbn(primaryIsbn);

    if (!olBook) {
      return res.status(404).json({
        success: false,
        message: `No book found on Open Library matching ISBN: ${primaryIsbn}`
      });
    }

    const unifiedBook = olBook;

    const result = await upsertBookRecord(unifiedBook, {
      totalCopies: parseInt(totalCopies, 10) || 3,
      shelfLocation
    });

    res.status(200).json({
      success: true,
      message: `Book ${result.status} successfully by ISBN`,
      data: result.book,
      status: result.status
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Initiate bulk import job across dual APIs
// @route   POST /api/books/import/bulk
// @access  Private (Admin only)
const importBulkBooks = async (req, res, next) => {
  try {
    const { query, importType = 'query', limit = 20 } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Search query or keyword is required for bulk import'
      });
    }

    const requestedLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500);
    const jobId = 'JOB-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6);

    const job = await BookImportJob.create({
      jobId,
      query: query.trim(),
      importType,
      totalRequested: requestedLimit,
      status: 'pending',
      initiatedBy: req.user._id,
      initiatedByName: req.user.name
    });

    // Run import asynchronously in background worker
    setImmediate(() => {
      runImportJob(jobId).catch(err => {
        console.error(`Background job ${jobId} failed:`, err);
      });
    });

    res.status(202).json({
      success: true,
      message: `Bulk import job started for "${query.trim()}" (Limit: ${requestedLimit})`,
      jobId,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get import job progress and telemetry
// @route   GET /api/books/import/jobs/:jobId
// @access  Private (Admin only)
const getImportJobStatus = async (req, res, next) => {
  try {
    const job = await BookImportJob.findOne({ jobId: req.params.jobId });
    if (!job) {
      return res.status(404).json({ success: false, message: 'Import job not found' });
    }

    res.status(200).json({
      success: true,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an ongoing import job
// @route   POST /api/books/import/jobs/:jobId/cancel
// @access  Private (Admin only)
const cancelImportJob = async (req, res, next) => {
  try {
    const job = await BookImportJob.findOne({ jobId: req.params.jobId });
    if (!job) {
      return res.status(404).json({ success: false, message: 'Import job not found' });
    }

    job.cancelled = true;
    job.status = 'cancelled';
    job.completedAt = new Date();
    await job.save();

    res.status(200).json({
      success: true,
      message: `Import job ${job.jobId} cancelled successfully`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get history of import jobs
// @route   GET /api/books/import/history
// @access  Private (Admin only)
const getImportHistory = async (req, res, next) => {
  try {
    const history = await BookImportJob.find()
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBooks,
  getBookById,
  searchBooks,
  getBookCategories,
  createBook,
  updateBook,
  deleteBook,
  importSingleBook,
  importByIsbn,
  importBulkBooks,
  getImportJobStatus,
  cancelImportJob,
  getImportHistory
};
