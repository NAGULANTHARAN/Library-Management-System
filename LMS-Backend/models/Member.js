const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    memberId: {
      type: String,
      required: [true, 'Please provide Member ID'],
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Please provide member name'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Please provide member email'],
      unique: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: [true, 'Please provide phone number'],
      trim: true
    },
    address: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active'
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    membershipDate: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

memberSchema.index({ memberId: 1, email: 1 });
memberSchema.index({ name: 'text', email: 'text', memberId: 'text' });

module.exports = mongoose.model('Member', memberSchema);
