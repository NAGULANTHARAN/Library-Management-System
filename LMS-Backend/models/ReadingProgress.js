const mongoose = require('mongoose');

const readingProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true
    },
    format: {
      type: String,
      enum: ['epub', 'pdf', 'html', 'txt', 'external'],
      default: 'epub'
    },
    location: {
      type: String,
      default: ''
    },
    chapterTitle: {
      type: String,
      default: ''
    },
    currentPage: {
      type: Number,
      default: 1,
      min: 1
    },
    totalPages: {
      type: Number,
      default: 0,
      min: 0
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    bookmarks: [
      {
        label: { type: String, trim: true, default: 'Bookmark' },
        location: { type: String, required: true },
        page: { type: Number, default: 1 },
        percentage: { type: Number, default: 0 },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    readerSettings: {
      theme: { type: String, enum: ['light', 'dark', 'sepia'], default: 'light' },
      fontSize: { type: Number, default: 18, min: 12, max: 32 },
      lineHeight: { type: Number, default: 1.7, min: 1.2, max: 2.5 }
    },
    lastReadAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

readingProgressSchema.index({ user: 1, book: 1 }, { unique: true });
readingProgressSchema.index({ user: 1, lastReadAt: -1 });

module.exports = mongoose.model('ReadingProgress', readingProgressSchema);
