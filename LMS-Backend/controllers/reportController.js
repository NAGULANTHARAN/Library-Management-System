const Book = require('../models/Book');
const User = require('../models/User');

const getReports = async (req, res, next) => {
  try {
    const { type = 'inventory', startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    let reportData = [];

    switch (type) {
      case 'inventory':
        reportData = await Book.find({
          isPublished: { $ne: false },
          bookStatus: { $ne: 'Archived' },
          language: 'en',
          ...dateFilter
        })
          .select('bookId title author categoryName language publicationYear source isReadable isDownloadable')
          .sort({ bookId: 1 });
        break;

      case 'members':
        reportData = await User.find({ role: 'user', ...dateFilter })
          .select('memberId name email phone status createdAt')
          .sort({ createdAt: -1 });
        break;

      default:
        reportData = [];
    }

    res.status(200).json({
      success: true,
      type,
      count: reportData.length,
      data: reportData
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReports
};
