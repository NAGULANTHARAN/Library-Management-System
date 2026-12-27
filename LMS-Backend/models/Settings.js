const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default_settings'
    },
    libraryName: {
      type: String,
      default: 'Readsify Digital Library'
    },
    borrowingPeriodDays: {
      type: Number,
      default: 14,
      min: 1
    },
    maxActiveBooksPerUser: {
      type: Number,
      default: 5,
      min: 1
    },
    overdueFinePerDay: {
      type: Number,
      default: 5,
      min: 0
    },
    reservationExpiryDays: {
      type: Number,
      default: 3,
      min: 1
    },
    contactEmail: {
      type: String,
      default: 'support@readsify.lib'
    },
    contactPhone: {
      type: String,
      default: '+1 (800) 555-0199'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
