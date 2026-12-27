const User = require('../models/User');
const Counter = require('../models/Counter');
const { formatUserResponse, validatePasswordStrength } = require('./authController');

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search, status } = req.query;
    const query = {};

    if (role) {
      query.role = role.toLowerCase().trim();
    }
    if (status) {
      query.status = status.toLowerCase().trim();
    }
    if (search) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { name: rx },
        { fullName: rx },
        { email: rx },
        { memberId: rx }
      ];
    }

    const users = await User.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users.map(formatUserResponse),
      users: users.map(formatUserResponse)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user by ID
// @route   GET /api/admin/users/:id
// @access  Private/Admin
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      data: formatUserResponse(user),
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin create user (including promoting/creating admins)
// @route   POST /api/admin/users
// @access  Private/Admin
const createUser = async (req, res, next) => {
  try {
    const rawName = req.body.fullName || req.body.name || '';
    const email = String(req.body.email || '').toLowerCase().trim();
    const { password, role, status, phone } = req.body;

    if (!rawName.trim() || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      return res.status(400).json({ success: false, message: strengthErr });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const targetRole = String(role || 'user').toLowerCase().trim() === 'admin' ? 'admin' : 'user';
    const memberId = await Counter.getNextSequence('memberId', targetRole === 'admin' ? 'LIB-ADM' : 'LIB-USR', 4);

    // Password is hashed once by User pre('save') hook
    const user = await User.create({
      memberId,
      name: rawName.trim(),
      fullName: rawName.trim(),
      email,
      password,
      phone: phone || '',
      role: targetRole,
      status: status === 'inactive' ? 'inactive' : 'active',
      isActive: status !== 'inactive'
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: formatUserResponse(user),
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res, next) => {
  try {
    const { name, fullName, role, isActive, status, password, phone } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updatedName = (fullName || name || '').trim();
    if (updatedName) {
      user.name = updatedName;
      user.fullName = updatedName;
    }
    if (phone !== undefined) user.phone = phone;
    if (role) {
      user.role = String(role).toLowerCase().trim() === 'admin' ? 'admin' : 'user';
    }
    if (status) {
      user.status = status;
      user.isActive = status === 'active';
    } else if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
      user.status = user.isActive ? 'active' : 'inactive';
    }
    if (password) {
      const strengthErr = validatePasswordStrength(password);
      if (strengthErr) {
        return res.status(400).json({ success: false, message: strengthErr });
      }
      user.password = password;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: formatUserResponse(user),
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle or set user status (Active / Inactive)
// @route   PATCH /api/admin/users/:id/status
// @access  Private/Admin
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    }

    const nextStatus = req.body?.status
      ? req.body.status
      : (user.status === 'active' ? 'inactive' : 'active');

    user.status = nextStatus;
    user.isActive = nextStatus === 'active';
    await user.save();

    res.status(200).json({
      success: true,
      message: `User marked as ${user.isActive ? 'Active' : 'Inactive'}`,
      data: formatUserResponse(user),
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser
};
