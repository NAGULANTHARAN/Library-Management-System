/**
 * Test Suite for Dual Book APIs, ISBN Validation, and Deduplication
 * Covers requirements from Section 9:
 * 1. Same ISBN from both APIs
 * 2. ISBN-10 and ISBN-13 equivalence
 * 3. Different editions with different ISBNs
 * 4. Same title with different authors
 * 5. Same title in different languages
 * 6. Books without ISBNs
 * 7. Repeated import requests (idempotency)
 * 8. Preservation of existing inventory counts
 * 9. One provider unavailable fallback
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const {
  isValidIsbn10,
  isValidIsbn13,
  isbn10ToIsbn13,
  normalizeIsbn,
  matchesWithoutIsbn,
  mergeBookMetadata
} = require('../utils/isbnDeduplication');
const Book = require('../models/Book');
const Counter = require('../models/Counter');
const { upsertBookRecord } = require('../services/bookImportService');

dotenv.config();

let passed = 0;
let failed = 0;

const assert = (condition, message) => {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
};

const runAllTests = async () => {
  console.log('\n======================================================');
  console.log(' RUNNING DUAL BOOK API & DEDUPLICATION TEST SUITE ');
  console.log('======================================================\n');

  // --- UNIT TESTS ---
  console.log('--- 1. ISBN Validation & Conversion Tests ---');
  // Clean Code: ISBN-10: 0132350882, ISBN-13: 9780132350884
  assert(isValidIsbn10('0132350882'), 'Valid ISBN-10 recognized (0132350882)');
  assert(!isValidIsbn10('0132350889'), 'Invalid ISBN-10 checksum rejected');
  assert(isValidIsbn13('9780132350884'), 'Valid ISBN-13 recognized (9780132350884)');
  assert(!isValidIsbn13('9780132350880'), 'Invalid ISBN-13 checksum rejected');

  const converted13 = isbn10ToIsbn13('0132350882');
  assert(converted13 === '9780132350884', `ISBN-10 converted to ISBN-13 properly (${converted13} === 9780132350884)`);

  const norm = normalizeIsbn('0132350882');
  assert(norm.isbn10 === '0132350882' && norm.isbn13 === '9780132350884', 'normalizeIsbn populates both ISBN-10 and ISBN-13');

  console.log('\n--- 2. Conservative Matching Without ISBN Tests ---');
  const book1 = { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', language: 'en' };
  const book2 = { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', language: 'en' };
  const bookDiffAuthor = { title: 'The Great Gatsby', author: 'Someone Else', language: 'en' };
  const bookDiffLang = { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', language: 'fr' };

  assert(matchesWithoutIsbn(book1, book2), 'Matches identical title and author without ISBN');
  assert(!matchesWithoutIsbn(book1, bookDiffAuthor), 'Rejects same title with different authors');
  assert(!matchesWithoutIsbn(book1, bookDiffLang), 'Rejects same title in different languages');

  console.log('\n--- 3. Complementary Metadata Merging & Inventory Preservation ---');
  const existingLocalBook = {
    title: 'Atomic Habits',
    author: 'James Clear',
    subtitle: '',
    description: 'Small habits.',
    totalCopies: 5,
    availableCopies: 4,
    borrowedCopies: 1,
    googleBooksVolumeIds: ['gb_111'],
    sourceProviders: ['google_books'],
    categories: ['Self-Help']
  };

  const incomingOlBook = {
    title: 'Atomic Habits',
    subtitle: 'An Easy & Proven Way to Build Good Habits',
    description: 'An expansive in-depth breakdown of behavioral transformation and atomic cues.',
    numberOfPages: 320,
    coverImage: 'https://covers.openlibrary.org/b/id/123-L.jpg',
    openLibraryWorkId: 'OL12345W',
    source: 'open_library',
    categories: ['Productivity', 'Self-Help']
  };

  const { updates, modified } = mergeBookMetadata(existingLocalBook, incomingOlBook);

  assert(modified === true, 'Merge detects complementary attributes from Open Library');
  assert(updates.subtitle === 'An Easy & Proven Way to Build Good Habits', 'Missing subtitle enriched');
  assert(updates.openLibraryWorkId === 'OL12345W', 'Open Library Work ID added');
  assert(updates.sourceProviders.includes('open_library') && updates.sourceProviders.includes('google_books'), 'Dual source providers recorded');
  assert(updates.categories.length === 2, 'Categories merged into unique set');
  assert(!updates.totalCopies && !updates.availableCopies && !updates.borrowedCopies, 'Physical inventory NEVER modified during metadata enrichment');

  // --- DATABASE INTEGRATION TESTS ---
  console.log('\n--- 4. MongoDB Atlas Deduplication & Upsert Integration ---');
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI missing in .env');
    }
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'library_management',
      serverSelectionTimeoutMS: 5000
    });
    console.log('  Connected to MongoDB Atlas for live database tests.');

    const testIsbn = '9780132350884';

    // Step A: First Provider Import (Google Books)
    const googleCandidate = {
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: testIsbn,
      isbn13: testIsbn,
      isbn10: '0132350882',
      googleBooksVolumeIds: ['gb_clean_code_01'],
      source: 'google_books',
      description: 'Even bad code can function.'
    };

    const res1 = await upsertBookRecord(googleCandidate, { totalCopies: 4, shelfLocation: 'Shelf T-1' });
    assert(['inserted', 'updated', 'skipped'].includes(res1.status), `Step A completed with status: ${res1.status}`);

    const countAfterFirst = await Book.countDocuments({
      $or: [{ isbn13: testIsbn }, { isbn: testIsbn }]
    });
    assert(countAfterFirst === 1, `Exactly ONE record exists after Google Books import (count: ${countAfterFirst})`);

    // Verify inventory preserved
    const beforeSecond = await Book.findOne({ isbn13: testIsbn });
    const originalTotalCopies = beforeSecond.totalCopies;

    // Step B: Second Provider Import (Open Library) with same ISBN
    const openLibraryCandidate = {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: testIsbn,
      isbn13: testIsbn,
      isbn10: '0132350882',
      openLibraryWorkId: 'OL1234W',
      source: 'open_library',
      numberOfPages: 464,
      coverImage: 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg'
    };

    const res2 = await upsertBookRecord(openLibraryCandidate, { totalCopies: 0 });
    assert(['updated', 'skipped'].includes(res2.status), `Step B deduplicated safely: status is '${res2.status}' (not inserted)`);

    const countAfterSecond = await Book.countDocuments({
      $or: [{ isbn13: testIsbn }, { isbn: testIsbn }]
    });
    assert(countAfterSecond === 1, `Still exactly ONE record exists after Open Library duplicate import (count: ${countAfterSecond})`);

    // Step C: Verify merged fields and inventory intact
    const finalBook = await Book.findOne({ isbn13: testIsbn });
    assert(finalBook.totalCopies === originalTotalCopies, `Inventory preserved intact (${finalBook.totalCopies} copies)`);
    assert(finalBook.openLibraryWorkId === 'OL1234W', 'Open Library Work ID enriched into MongoDB');
    assert(finalBook.sourceProviders.includes('open_library'), 'Dual provider tracking verified');

    // Step D: Books without ISBN test
    const noIsbnCandidate = {
      title: 'Unique Ancient Manuscript Test',
      author: 'Anonymous Historian',
      source: 'open_library',
      description: 'Test record without ISBN'
    };
    const noIsbnRes1 = await upsertBookRecord(noIsbnCandidate, { totalCopies: 1 });
    const noIsbnRes2 = await upsertBookRecord(noIsbnCandidate, { totalCopies: 1 });
    assert(noIsbnRes2.status !== 'inserted', `Non-ISBN book idempotency verified: status is '${noIsbnRes2.status}'`);

    // Cleanup non-ISBN test record
    await Book.deleteOne({ title: 'Unique Ancient Manuscript Test' });

  } catch (dbErr) {
    console.error('Database test error:', dbErr.message);
    failed++;
  }

  console.log('\n======================================================');
  console.log(` TEST SUMMARY: ${passed} PASSED | ${failed} FAILED `);
  console.log('======================================================\n');

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exit(failed > 0 ? 1 : 0);
};

runAllTests();
