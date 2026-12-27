const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const Counter = require('../models/Counter');
const ActivityLog = require('../models/ActivityLog');
const { searchOpenLibrary, getOpenLibraryBookById } = require('../services/openLibraryService');
const { protect, authorize } = require('../middleware/auth');

// @desc    Search Open Library catalog
// @route   GET /api/external-books/search
// @access  Public
router.get('/search', async (req, res, next) => {
  try {
    const { query, limit = 20 } = req.query;

    if (!query || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const olResponse = await searchOpenLibrary(`${query.trim()} language:eng`, parseInt(limit, 10));
    const results = ((olResponse && olResponse.books) ? olResponse.books : [])
      .filter((b) => !b.language || ['en', 'eng'].includes(String(b.language).toLowerCase()));

    // Check which ones are already imported in the library
    const isbns = results.map(r => r.isbn).filter(Boolean);
    const existingBooks = await Book.find({
      $or: [
        { isbn: { $in: isbns } },
        { externalBookId: { $in: results.map(r => r.externalId).filter(Boolean) } }
      ]
    }).select('bookId isbn externalBookId availableCopies totalCopies');

    const existingMap = new Map();
    existingBooks.forEach(b => {
      if (b.isbn) existingMap.set(b.isbn, b);
      if (b.externalBookId) existingMap.set(b.externalBookId, b);
    });

    const enriched = results.map(book => {
      const matched = (book.isbn && existingMap.get(book.isbn)) || (book.externalId && existingMap.get(book.externalId));
      return {
        ...book,
        isImported: Boolean(matched),
        importedBookId: matched ? matched.bookId : null,
        libraryAvailableCopies: matched ? matched.availableCopies : 0
      };
    });

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get curated discovery lists by category using dual API service
// @route   GET /api/external-books/recent
// @access  Public
router.get('/recent', async (req, res, next) => {
  try {
    const category = req.query.category || 'Love & Romance';
    const { fetchAndMergeExternalBooks } = require('../services/bookImportService');
    const result = await fetchAndMergeExternalBooks(`${category} language:eng`, 12, 1);
    const books = (result.mergedBooks || []).filter((b) => !b.language || ['en', 'eng'].includes(String(b.language).toLowerCase()));
    res.status(200).json({
      success: true,
      category,
      data: books
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single external volume details from Open Library
// @route   GET /api/external-books/:source/:id
// @access  Public
router.get('/:source/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = await getOpenLibraryBookById(id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'External book details not found'
      });
    }

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Admin Import external book to MongoDB catalog
// @route   POST /api/external-books/import
// @access  Private (Admin only)
router.post('/import', protect, authorize('admin'), async (req, res, next) => {
  try {
    const {
      externalId,
      externalSource,
      title,
      subtitle,
      author,
      isbn10,
      isbn13,
      isbn,
      publisher,
      publishedDate,
      categoryName,
      category,
      language,
      numberOfPages,
      description,
      coverImage,
      totalCopies = 3,
      shelfLocation = 'Shelf B-2',
      averageRating,
      previewLink,
      externalPurchaseLink
    } = req.body;

    if (!title || !author) {
      return res.status(400).json({
        success: false,
        message: 'Book title and author are required to import'
      });
    }

    if (language && !['en', 'eng', 'english'].includes(String(language).toLowerCase().trim())) {
      return res.status(400).json({
        success: false,
        message: 'Only English-language storytelling books are permitted in this library.'
      });
    }

    // Check duplicate import using ISBN or externalBookId
    const targetIsbn = isbn || isbn13 || isbn10;
    const existing = await Book.findOne({
      $or: [
        ...(targetIsbn ? [{ isbn: targetIsbn }, { isbn13: targetIsbn }, { isbn10: targetIsbn }] : []),
        ...(externalId && externalSource ? [{ externalBookId: externalId, externalDataSource: externalSource }] : [])
      ]
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `This book is already in the library catalog (${existing.bookId}: ${existing.title})`
      });
    }

    // Generate unique internal ID
    const bookId = await Counter.getNextSequence('bookId', 'LIB-BK', 4);
    const parsedTotal = parseInt(totalCopies, 10) || 1;

    const importedBook = await Book.create({
      bookId,
      title,
      subtitle: subtitle || '',
      author,
      isbn10: isbn10 || '',
      isbn13: isbn13 || '',
      isbn: targetIsbn || '',
      publisher: publisher || '',
      publishedDate: publishedDate || '',
      category: category || null,
      categoryName: categoryName || 'General',
      language: language || 'en',
      numberOfPages: parseInt(numberOfPages, 10) || 0,
      description: description || '',
      coverImage: coverImage || '',
      totalCopies: parsedTotal,
      availableCopies: parsedTotal,
      borrowedCopies: 0,
      shelfLocation: shelfLocation || 'Shelf B-2',
      bookStatus: 'Available',
      averageRating: parseFloat(averageRating) || 0,
      previewLink: previewLink || '',
      externalPurchaseLink: externalPurchaseLink || '',
      externalDataSource: externalSource || 'google_books',
      externalBookId: externalId || ''
    });

    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'BOOK_IMPORTED',
      details: `Imported '${importedBook.title}' from ${externalSource || 'external API'} with ${parsedTotal} copies.`
    });

    res.status(201).json({
      success: true,
      message: 'Book imported into library catalog successfully',
      data: importedBook
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
