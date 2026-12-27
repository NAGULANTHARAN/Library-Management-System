const User = require('../models/User');
const ReadingProgress = require('../models/ReadingProgress');
const Wishlist = require('../models/Wishlist');
const Counter = require('../models/Counter');

// Get all members
const getMembers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const query = { role: 'user' };
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { memberId: searchRegex }
      ];
    }
    if (req.query.status) {
      query.status = req.query.status;
    }

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Compute digital reading activity stats for each member
    const enriched = await Promise.all(
      users.map(async (u) => {
        const [readingCount, wishlistCount] = await Promise.all([
          ReadingProgress.countDocuments({ user: u._id }),
          Wishlist.countDocuments({ user: u._id })
        ]);

        return {
          ...u.toObject(),
          readingCount,
          wishlistCount
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enriched.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: enriched
    });
  } catch (error) {
    next(error);
  }
};

// Admin create user
const createMember = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const memberId = await Counter.getNextSequence('memberId', 'LIB-USR', 4);

    const user = await User.create({
      memberId,
      name,
      email: email.toLowerCase().trim(),
      password,
      phone: phone || '',
      role: role === 'admin' ? 'admin' : 'user',
      status: 'active'
    });

    res.status(201).json({
      success: true,
      message: 'Member created successfully',
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Toggle status (Activate / Deactivate)
const toggleMemberStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.status = user.status === 'active' ? 'inactive' : 'active';
    await user.save();

    res.status(200).json({
      success: true,
      message: `Account status set to ${user.status}`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Admin Reset Member Password securely
const resetMemberPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Password securely reset for ${user.name}`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMembers,
  createMember,
  toggleMemberStatus,
  resetMemberPassword
};
