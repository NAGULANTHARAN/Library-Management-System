const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Counter = require('../models/Counter');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getJwtSecret = () => process.env.JWT_SECRET || 'lms_jwt_secret_dev_key';
const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || `${getJwtSecret()}_refresh`;

const generateAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });

const generateRefreshToken = (user) =>
  jwt.sign({ id: user._id, type: 'refresh' }, getRefreshSecret(), {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  });

const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

const validatePasswordStrength = (password) => {
  if (!password || typeof password !== 'string') {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Password must include uppercase, lowercase, and a number or special character';
  }
  return null;
};

const formatUserResponse = (user) => ({
  id: user._id,
  memberId: user.memberId,
  name: user.name,
  fullName: user.fullName || user.name,
  username: user.username || '',
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  status: user.status,
  isActive: user.isActive !== false && user.status === 'active',
  isEmailVerified: Boolean(user.isEmailVerified),
  mustChangePassword: Boolean(user.mustChangePassword),
  profileImage: user.profileImage || user.avatar || '',
  lastLoginAt: user.lastLoginAt || null,
  createdAt: user.createdAt
});

// @desc    Register a new user (Strictly role: 'user')
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const rawName = req.body.fullName || req.body.name || '';
    const fullName = rawName.trim();
    const rawEmail = req.body.email || '';
    const email = rawEmail.toLowerCase().trim();
    const { password, confirmPassword, phone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email address, and password'
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists'
      });
    }

    const memberId = await Counter.getNextSequence('memberId', 'LIB-USR', 4);

    // Strictly enforce 'user' role for all public registrations
    const user = await User.create({
      memberId,
      name: fullName,
      fullName,
      email,
      username: email.split('@')[0],
      password,
      phone: (phone || '').trim(),
      role: 'user',
      status: 'active',
      isActive: true,
      isEmailVerified: false,
      mustChangePassword: false
    });

    // Notify admins asynchronously without blocking registration
    User.find({ role: 'admin' })
      .select('_id')
      .then((admins) =>
        Promise.all(
          admins.map((admin) =>
            Notification.create({
              recipient: admin._id,
              title: 'New Member Registration',
              message: `${user.name} (${user.memberId}) registered an account.`,
              type: 'new_user',
              link: '/admin/members'
            })
          )
        )
      )
      .catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Please sign in with your email and password.',
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login User / Admin
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const rawEmail = req.body.email || '';
    const email = String(rawEmail).toLowerCase().trim();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email address and password'
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    const user = await User.findOne({ email }).select('+password +refreshTokenHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (user.status !== 'active' || user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact the library administrator.'
      });
    }

    const token = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.lastLoginAt = new Date();
    user.refreshTokenHash = hashToken(refreshToken);
    await user.save({ validateBeforeSave: false });

    ActivityLog.create({
      user: user._id,
      userName: user.name,
      userRole: user.role,
      action: 'USER_LOGIN',
      details: `${user.role.toUpperCase()} logged in (${user.email})`
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      refreshToken,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public (requires valid refreshToken)
const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required'
      });
    }

    const decoded = jwt.verify(refreshToken, getRefreshSecret());
    if (!decoded || decoded.type !== 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    const user = await User.findById(decoded.id).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token is invalid or revoked'
      });
    }

    if (user.status !== 'active' || user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    user.refreshTokenHash = hashToken(newRefreshToken);
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      token: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token'
    });
  }
};

// @desc    Logout User & revoke refresh token
// @route   POST /api/auth/logout
// @access  Public / Optional Auth
const logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      if (decoded?.id) {
        await User.findByIdAndUpdate(decoded.id, { $unset: { refreshTokenHash: 1 } });
      }
    }
  } catch {
    // Allow logout even if access token already expired
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// @desc    Get Current User Profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password Request
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address'
      });
    }

    const rawResetToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = hashToken(rawResetToken);
    user.resetPasswordExpire = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const payload = {
      success: true,
      message: 'Password reset token generated.'
    };
    if (process.env.NODE_ENV !== 'production') {
      payload.resetToken = rawResetToken;
    }

    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password with token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Reset token and new password are required'
      });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpire: { $gt: Date.now() }
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token'
      });
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.refreshTokenHash = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password has been updated successfully. You can now sign in.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change Password for authenticated user
// @route   POST /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match'
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    user.refreshTokenHash = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please sign in again with your new password.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  refreshAccessToken,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  validatePasswordStrength,
  formatUserResponse
};
