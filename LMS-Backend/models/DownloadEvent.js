const mongoose = require('mongoose');

const downloadEventSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false
    },
    format: {
      type: String,
      required: true,
      trim: true
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true
    },
    accessType: {
      type: String,
      required: true
    },
    ipAddress: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

downloadEventSchema.index({ book: 1, createdAt: -1 });
downloadEventSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('DownloadEvent', downloadEventSchema);
