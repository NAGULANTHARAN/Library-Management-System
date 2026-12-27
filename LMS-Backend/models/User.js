const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    memberId: {
      type: String,
      unique: true,
      sparse: true
    },
    name: {
      type: String,
      required: [true, 'Please enter full name'],
      trim: true
    },
    fullName: {
      type: String,
      trim: true,
      default: ''
    },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    email: {
      type: String,
      required: [true, 'Please enter email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please enter a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Please enter password'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    role: {
      type: String,
      enum: ['admin', 'user'],
      default: 'user'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    mustChangePassword: {
      type: Boolean,
      default: false
    },
    avatar: {
      type: String,
      default: ''
    },
    profileImage: {
      type: String,
      default: ''
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    refreshTokenHash: {
      type: String,
      select: false
    },
    resetPasswordToken: {
      type: String,
      select: false
    },
    resetPasswordExpire: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        delete ret.password;
        delete ret.refreshTokenHash;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        return ret;
      }
    }
  }
);

// Keep name/fullName, avatar/profileImage, status/isActive, and role casing synchronized
userSchema.pre('validate', function (next) {
  if (this.fullName && !this.name) {
    this.name = this.fullName;
  }
  if (this.name && !this.fullName) {
    this.fullName = this.name;
  }
  if (this.profileImage && !this.avatar) {
    this.avatar = this.profileImage;
  }
  if (this.avatar && !this.profileImage) {
    this.profileImage = this.avatar;
  }
  if (typeof this.role === 'string') {
    const normalizedRole = this.role.toLowerCase().trim();
    if (normalizedRole === 'admin' || normalizedRole === 'user') {
      this.role = normalizedRole;
    }
  }
  if (this.isModified('status') && !this.isModified('isActive')) {
    this.isActive = this.status === 'active';
  } else if (this.isModified('isActive') && !this.isModified('status')) {
    this.status = this.isActive ? 'active' : 'inactive';
  } else if (this.isNew) {
    this.isActive = this.status === 'active';
  }
  if (this.email) {
    this.email = this.email.toLowerCase().trim();
  }
  if (!this.username && this.email) {
    this.username = this.email.split('@')[0];
  }
  next();
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password helper
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!enteredPassword || !this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.index({ role: 1, status: 1 });

module.exports = mongoose.model('User', userSchema);
module.exports.EMAIL_REGEX = EMAIL_REGEX;
