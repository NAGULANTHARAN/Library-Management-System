const mongoose = require('mongoose');

const ACCESS_TYPES = [
  'PUBLIC_DOMAIN',
  'OPEN_LICENSE',
  'AUTHORIZED_FREE',
  'PREVIEW_ONLY',
  'BORROW_ONLY',
  'RESTRICTED',
  'UNKNOWN'
];

const IMPORT_STATUSES = ['pending', 'imported', 'verified', 'needs_review', 'failed', 'unavailable'];

const normalizeTextValue = (val) => {
  if (!val || typeof val !== 'string') return '';
  return val
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const slugify = (text) => {
  const base = (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || 'book';
};

const bookSchema = new mongoose.Schema(
  {
    bookId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Please enter book title'],
      trim: true
    },
    subtitle: {
      type: String,
      trim: true,
      default: ''
    },
    normalizedTitle: {
      type: String,
      trim: true,
      default: ''
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true
    },
    author: {
      type: String,
      required: [true, 'Please enter author name'],
      trim: true
    },
    authors: {
      type: [String],
      default: []
    },
    normalizedAuthors: {
      type: [String],
      default: []
    },
    authorDetails: [
      {
        name: { type: String, trim: true },
        birthYear: { type: Number, default: null },
        deathYear: { type: Number, default: null }
      }
    ],
    isbn10: {
      type: String,
      trim: true,
      default: ''
    },
    isbn13: {
      type: String,
      trim: true,
      default: ''
    },
    isbn: {
      type: String,
      trim: true,
      default: ''
    },
    publisher: {
      type: String,
      trim: true,
      default: ''
    },
    publishedDate: {
      type: String,
      trim: true,
      default: ''
    },
    publicationYear: {
      type: Number,
      default: null
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: false
    },
    categoryName: {
      type: String,
      trim: true,
      default: 'General'
    },
    categories: {
      type: [String],
      default: []
    },
    subjects: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    emotionalThemes: {
      type: [String],
      default: []
    },
    storyTags: {
      type: [String],
      default: []
    },
    archivedAt: {
      type: Date,
      default: null
    },
    archiveReason: {
      type: String,
      trim: true,
      default: ''
    },
    language: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'en'
    },
    languages: {
      type: [String],
      default: ['en']
    },
    numberOfPages: {
      type: Number,
      default: 0
    },
    pageCount: {
      type: Number,
      default: 0
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    coverImage: {
      type: String,
      default: ''
    },
    thumbnail: {
      type: String,
      default: ''
    },
    thumbnailImage: {
      type: String,
      default: ''
    },
    // Primary source & multi-source tracking
    source: {
      type: String,
      trim: true,
      default: 'manual'
    },
    sourceId: {
      type: String,
      trim: true,
      default: ''
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: ''
    },
    sources: [
      {
        provider: { type: String, trim: true },
        externalId: { type: String, trim: true },
        sourceUrl: { type: String, trim: true },
        lastSyncedAt: { type: Date, default: Date.now }
      }
    ],
    identifiers: {
      gutenbergId: { type: String, trim: true, default: '' },
      openLibraryId: { type: String, trim: true, default: '' },
      googleBooksId: { type: String, trim: true, default: '' },
      internetArchiveId: { type: String, trim: true, default: '' },
      standardEbooksId: { type: String, trim: true, default: '' },
      wikisourceId: { type: String, trim: true, default: '' }
    },
    formats: [
      {
        type: { type: String, trim: true }, // 'epub' | 'pdf' | 'html' | 'txt'
        mimeType: { type: String, trim: true },
        url: { type: String, trim: true },
        fileSize: { type: Number, default: 0 },
        canRead: { type: Boolean, default: false },
        canDownload: { type: Boolean, default: false },
        lastVerifiedAt: { type: Date, default: Date.now }
      }
    ],
    readUrl: {
      type: String,
      trim: true,
      default: ''
    },
    previewUrl: {
      type: String,
      trim: true,
      default: ''
    },
    accessType: {
      type: String,
      enum: ACCESS_TYPES,
      default: 'UNKNOWN'
    },
    copyrightStatus: {
      type: String,
      trim: true,
      default: 'Unknown'
    },
    license: {
      type: String,
      trim: true,
      default: ''
    },
    licenseUrl: {
      type: String,
      trim: true,
      default: ''
    },
    rightsEvidenceUrl: {
      type: String,
      trim: true,
      default: ''
    },
    permittedTerritories: {
      type: [String],
      default: []
    },
    rightsVerifiedAt: {
      type: Date,
      default: null
    },
    isFree: {
      type: Boolean,
      default: false
    },
    isReadable: {
      type: Boolean,
      default: false
    },
    isDownloadable: {
      type: Boolean,
      default: false
    },
    isPublished: {
      type: Boolean,
      default: true
    },
    sourceDownloadCount: {
      type: Number,
      default: 0,
      min: 0
    },
    views: {
      type: Number,
      default: 0,
      min: 0
    },
    downloads: {
      type: Number,
      default: 0,
      min: 0
    },
    importStatus: {
      type: String,
      enum: IMPORT_STATUSES,
      default: 'imported'
    },
    // Legacy compatibility fields
    openLibraryWorkId: {
      type: String,
      trim: true,
      default: ''
    },
    openLibraryEditionIds: {
      type: [String],
      default: []
    },
    googleBooksVolumeIds: {
      type: [String],
      default: []
    },
    sourceProviders: {
      type: [String],
      default: ['manual']
    },
    externalLinks: {
      preview: { type: String, default: '' },
      purchase: { type: String, default: '' },
      info: { type: String, default: '' }
    },
    totalCopies: {
      type: Number,
      required: [true, 'Please enter total number of copies'],
      min: [0, 'Total copies cannot be negative'],
      default: 0
    },
    availableCopies: {
      type: Number,
      required: [true, 'Please enter available copies'],
      min: [0, 'Available copies cannot be negative'],
      default: 0
    },
    borrowedCopies: {
      type: Number,
      default: 0,
      min: 0
    },
    shelfLocation: {
      type: String,
      trim: true,
      default: 'Digital Collection'
    },
    bookStatus: {
      type: String,
      enum: ['Available', 'Low Stock', 'Out of Stock', 'Archived'],
      default: 'Available'
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    externalPurchaseLink: {
      type: String,
      trim: true,
      default: ''
    },
    previewLink: {
      type: String,
      trim: true,
      default: ''
    },
    externalDataSource: {
      type: String,
      default: 'manual'
    },
    externalBookId: {
      type: String,
      trim: true,
      default: ''
    },
    lastSyncedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

// Pre-save sync for canonical normalization and backward compatibility
bookSchema.pre('save', function (next) {
  if (this.numberOfPages && !this.pageCount) {
    this.pageCount = this.numberOfPages;
  }
  if (this.pageCount && !this.numberOfPages) {
    this.numberOfPages = this.pageCount;
  }
  if (this.author && (!this.authors || this.authors.length === 0)) {
    this.authors = [this.author];
  }
  if (!this.author && this.authors && this.authors.length > 0) {
    this.author = this.authors.join(', ');
  }
  if (!this.normalizedTitle && this.title) {
    this.normalizedTitle = normalizeTextValue(this.title);
  }
  if ((!this.normalizedAuthors || this.normalizedAuthors.length === 0) && this.authors && this.authors.length > 0) {
    this.normalizedAuthors = this.authors.map(normalizeTextValue).filter(Boolean);
  }
  if (!this.slug && this.title) {
    const idSuffix = this.bookId ? `-${this.bookId.toLowerCase()}` : '';
    this.slug = `${slugify(this.title)}${idSuffix}`;
  }
  if (this.thumbnail && !this.thumbnailImage) {
    this.thumbnailImage = this.thumbnail;
  }
  if (this.thumbnailImage && !this.thumbnail) {
    this.thumbnail = this.thumbnailImage;
  }
  if (!this.thumbnail && this.coverImage) {
    this.thumbnail = this.coverImage;
    this.thumbnailImage = this.coverImage;
  }
  if (this.previewUrl && !this.previewLink) {
    this.previewLink = this.previewUrl;
  }
  if (this.previewLink && !this.previewUrl) {
    this.previewUrl = this.previewLink;
  }
  if (!this.publicationYear && this.publishedDate) {
    const yearMatch = String(this.publishedDate).match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
    if (yearMatch) {
      this.publicationYear = parseInt(yearMatch[1], 10);
    }
  }
  if (this.language && (!this.languages || this.languages.length === 0)) {
    this.languages = [this.language];
  }

  // Keep bookStatus accurate for physical vs open-access digital holdings
  if (this.bookStatus !== 'Archived') {
    if (this.availableCopies > 0 || this.isReadable) {
      this.bookStatus = 'Available';
    } else {
      this.bookStatus = 'Out of Stock';
    }
  }
  next();
});

// Sparse unique indexes for reliable deduplication without crashing on empty strings
bookSchema.index(
  { isbn13: 1 },
  { unique: true, partialFilterExpression: { isbn13: { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { isbn10: 1 },
  { unique: true, partialFilterExpression: { isbn10: { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { slug: { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { 'identifiers.gutenbergId': 1 },
  { partialFilterExpression: { 'identifiers.gutenbergId': { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { 'identifiers.openLibraryId': 1 },
  { partialFilterExpression: { 'identifiers.openLibraryId': { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { 'identifiers.googleBooksId': 1 },
  { partialFilterExpression: { 'identifiers.googleBooksId': { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { 'identifiers.internetArchiveId': 1 },
  { partialFilterExpression: { 'identifiers.internetArchiveId': { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { googleBooksVolumeIds: 1 },
  { partialFilterExpression: { 'googleBooksVolumeIds.0': { $exists: true } } }
);
bookSchema.index(
  { openLibraryWorkId: 1 },
  { partialFilterExpression: { openLibraryWorkId: { $type: 'string', $gt: '' } } }
);
bookSchema.index(
  { openLibraryEditionIds: 1 },
  { partialFilterExpression: { 'openLibraryEditionIds.0': { $exists: true } } }
);

// Query & Catalog Indexes
bookSchema.index(
  { title: 'text', author: 'text', description: 'text', subjects: 'text', isbn: 'text', isbn13: 'text' },
  { language_override: 'textSearchLanguage', default_language: 'english' }
);
bookSchema.index({ normalizedTitle: 1, language: 1 });
bookSchema.index({ normalizedAuthors: 1 });
bookSchema.index({ category: 1 });
bookSchema.index({ categoryName: 1 });
bookSchema.index({ categories: 1 });
bookSchema.index({ language: 1 });
bookSchema.index({ source: 1, sourceId: 1 });
bookSchema.index({ 'sources.provider': 1, 'sources.externalId': 1 });
bookSchema.index({ accessType: 1, isPublished: 1 });
bookSchema.index({ isReadable: 1, isDownloadable: 1, isPublished: 1 });
bookSchema.index({ sourceDownloadCount: -1, views: -1, downloads: -1 });
bookSchema.index({ availableCopies: 1 });
bookSchema.index({ publicationYear: -1, publishedDate: -1, createdAt: -1 });
bookSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Book', bookSchema);
module.exports.ACCESS_TYPES = ACCESS_TYPES;
module.exports.IMPORT_STATUSES = IMPORT_STATUSES;
