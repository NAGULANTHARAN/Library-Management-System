const Book = require('../models/Book');
const User = require('../models/User');
const Wishlist = require('../models/Wishlist');
const ReadingProgress = require('../models/ReadingProgress');

const getDashboardStats = async (req, res, next) => {
  try {
    const isUser = req.user.role !== 'admin';
    const userId = req.user._id;

    if (isUser) {
      const [wishlistCount, readingCount] = await Promise.all([
        Wishlist.countDocuments({ user: userId }),
        ReadingProgress.countDocuments({ user: userId })
      ]);

      return res.status(200).json({
        success: true,
        stats: {
          wishlistCount,
          readingCount
        }
      });
    }

    const activeFilter = {
      isPublished: { $ne: false },
      bookStatus: { $ne: 'Archived' },
      language: 'en'
    };

    const [
      totalBooks,
      readableBooks,
      downloadableBooks,
      registeredUsers,
      recentlyAddedBooks,
      categoryDistribution
    ] = await Promise.all([
      Book.countDocuments(activeFilter),
      Book.countDocuments({ ...activeFilter, isReadable: true }),
      Book.countDocuments({ ...activeFilter, isDownloadable: true }),
      User.countDocuments({ role: 'user' }),
      Book.find(activeFilter).sort({ createdAt: -1 }).limit(5),
      Book.aggregate([
        { $match: activeFilter },
        {
          $group: {
            _id: '$categoryName',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 8 }
      ])
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalBooks,
        readableBooks,
        downloadableBooks,
        registeredUsers
      },
      charts: {
        categoryDistribution: categoryDistribution.map((c) => ({
          name: c._id || 'General',
          value: c.count
        }))
      },
      recentlyAddedBooks
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats
};
