const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = require('../config/db');
const Book = require('../models/Book');
const Category = require('../models/Category');
const BookImportJob = require('../models/BookImportJob');
const { runOpenAccessImport } = require('../modules/books/services/book-import.service');

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportCatalogReports = async () => {
  const reportsDir = path.join(__dirname, '../reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const books = await Book.find().sort({ createdAt: 1 }).lean();

  const jsonPayload = books.map((b) => ({
    bookId: b.bookId,
    title: b.title,
    authors: b.authors || [b.author],
    category: b.categoryName,
    categories: b.categories || [],
    language: b.language,
    source: b.source,
    sourceId: b.sourceId,
    sourceUrl: b.sourceUrl,
    readUrl: b.readUrl,
    downloadUrls: (b.formats || [])
      .filter((f) => f.canDownload)
      .map((f) => ({ format: f.type, url: f.url })),
    formats: (b.formats || []).map((f) => f.type),
    accessType: b.accessType,
    copyrightStatus: b.copyrightStatus,
    license: b.license,
    permittedTerritories: b.permittedTerritories || [],
    isReadable: b.isReadable,
    isDownloadable: b.isDownloadable
  }));

  const jsonPath = path.join(reportsDir, 'imported_books_report.json');
  fs.writeFileSync(jsonPath, JSON.stringify(jsonPayload, null, 2), 'utf8');

  const csvHeader = [
    'bookId',
    'title',
    'authors',
    'category',
    'language',
    'source',
    'sourceUrl',
    'readUrl',
    'downloadUrls',
    'formats',
    'accessType',
    'copyrightStatus'
  ];

  const csvRows = [csvHeader.join(',')];
  for (const item of jsonPayload) {
    csvRows.push(
      [
        item.bookId,
        item.title,
        item.authors.join('; '),
        item.category,
        item.language,
        item.source,
        item.sourceUrl,
        item.readUrl,
        item.downloadUrls.map((d) => `${d.format}:${d.url}`).join(' | '),
        item.formats.join('; '),
        item.accessType,
        item.copyrightStatus
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  const csvPath = path.join(reportsDir, 'imported_books_report.csv');
  fs.writeFileSync(csvPath, csvRows.join('\n'), 'utf8');

  return { jsonPath, csvPath, totalExported: jsonPayload.length };
};

const main = async () => {
  const target = parseInt(process.argv[2] || process.env.BOOK_IMPORT_TARGET || '500', 10);

  await connectDB();

  const dbStatsBefore = await mongoose.connection.db.stats();
  const usedMbBefore = Math.round(((dbStatsBefore.dataSize + dbStatsBefore.indexSize) / 1024 / 1024) * 100) / 100;
  console.log(`[Atlas Storage Before Import]: ${usedMbBefore} MB`);

  const jobId = `INIT-${Date.now()}`;
  const job = await BookImportJob.create({
    jobId,
    query: 'Initial Open-Access Library Collection',
    importType: 'bulk',
    providers: ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
    category: 'all',
    language: process.env.BOOK_DEFAULT_LANGUAGES || 'en,ta',
    totalRequested: target,
    status: 'in_progress',
    currentStage: 'Starting import...',
    initiatedByName: 'CLI Importer',
    startedAt: new Date()
  });

  const stats = await runOpenAccessImport({
    target,
    selectedProviders: ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
    category: 'all',
    languages: (process.env.BOOK_DEFAULT_LANGUAGES || 'en,ta').split(',').map((s) => s.trim()),
    job
  });

  job.status = 'completed';
  job.currentStage = 'Completed';
  job.completedAt = new Date();
  await job.save();

  const [
    totalBooks,
    fullyReadableBooks,
    downloadableBooks,
    englishBooks,
    tamilBooks,
    totalCategories,
    byProvider,
    byCategory,
    dbStatsAfter
  ] = await Promise.all([
    Book.countDocuments(),
    Book.countDocuments({ isReadable: true, accessType: { $in: ['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'] } }),
    Book.countDocuments({ isDownloadable: true }),
    Book.countDocuments({ language: 'en' }),
    Book.countDocuments({ language: 'ta' }),
    Category.countDocuments(),
    Book.aggregate([{ $group: { _id: '$source', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Book.aggregate([{ $group: { _id: '$categoryName', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    mongoose.connection.db.stats()
  ]);

  const usedMbAfter = Math.round(((dbStatsAfter.dataSize + dbStatsAfter.indexSize) / 1024 / 1024) * 100) / 100;
  const exported = await exportCatalogReports();

  console.log('\n=== OPEN-ACCESS DIGITAL LIBRARY IMPORT SUMMARY ===');
  console.log(
    JSON.stringify(
      {
        jobId,
        target,
        runStats: {
          inserted: stats.inserted,
          updated: stats.updated,
          duplicatesSkipped: stats.duplicate,
          filteredOut: stats.filteredOutCount,
          invalidUrls: stats.invalidUrlCount,
          failed: stats.failed,
          errorsSample: stats.errors.slice(0, 10)
        },
        atlasCounts: {
          totalBooks,
          fullyReadableBooks,
          downloadableBooks,
          englishBooks,
          tamilBooks,
          totalCategories,
          usedStorageMB: usedMbAfter
        },
        byProvider,
        byCategory,
        reports: exported
      },
      null,
      2
    )
  );

  await connectDB.disconnectDB();
  process.exit(0);
};

main().catch(async (err) => {
  console.error('Import script fatal error:', err);
  await connectDB.disconnectDB().catch(() => {});
  process.exit(1);
});
