const mongoose = require('mongoose');

const bookImportJobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true
    },
    query: {
      type: String,
      default: ''
    },
    importType: {
      type: String,
      enum: ['query', 'isbn', 'bulk', 'author', 'subject', 'sync', 'verify', 'retry'],
      default: 'query'
    },
    providers: {
      type: [String],
      default: ['gutendex', 'gutenberg', 'standard_ebooks', 'internet_archive', 'wikisource', 'open_library', 'google_books']
    },
    category: {
      type: String,
      default: 'all'
    },
    language: {
      type: String,
      default: 'en'
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
      default: 'pending'
    },
    totalRequested: {
      type: Number,
      default: 0
    },
    totalFetched: {
      type: Number,
      default: 0
    },
    insertedCount: {
      type: Number,
      default: 0
    },
    updatedCount: {
      type: Number,
      default: 0
    },
    skippedCount: {
      type: Number,
      default: 0
    },
    duplicateCount: {
      type: Number,
      default: 0
    },
    filteredOutCount: {
      type: Number,
      default: 0
    },
    invalidUrlCount: {
      type: Number,
      default: 0
    },
    failedCount: {
      type: Number,
      default: 0
    },
    currentStage: {
      type: String,
      default: 'Queued'
    },
    providerBreakdown: {
      type: Map,
      of: Number,
      default: {}
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    initiatedByName: {
      type: String,
      default: 'System Admin'
    },
    errorLogs: [
      {
        provider: String,
        bookTitle: String,
        sourceUrl: String,
        error: String,
        retryable: { type: Boolean, default: true },
        timestamp: { type: Date, default: Date.now }
      }
    ],
    failedCandidates: [
      {
        provider: String,
        externalId: String,
        title: String,
        payload: mongoose.Schema.Types.Mixed,
        error: String
      }
    ],
    cancelled: {
      type: Boolean,
      default: false
    },
    startedAt: {
      type: Date,
      default: Date.now
    },
    completedAt: Date
  },
  { timestamps: true }
);

bookImportJobSchema.index({ createdAt: -1 });
bookImportJobSchema.index({ status: 1 });

module.exports = mongoose.model('BookImportJob', bookImportJobSchema);
