const Wishlist = require('../models/Wishlist');
const Book = require('../models/Book');

const getWishlist = async (req, res, next) => {
  try {
    const items = await Wishlist.find({ user: req.user._id })
      .populate('book')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: items.length,
      data: items.map(i => i.book).filter(Boolean)
    });
  } catch (error) {
    next(error);
  }
};

const toggleWishlist = async (req, res, next) => {
  try {
    const { bookId } = req.body;
    const existing = await Wishlist.findOne({ user: req.user._id, book: bookId });

    if (existing) {
      await Wishlist.findByIdAndDelete(existing._id);
      return res.status(200).json({
        success: true,
        isWishlisted: false,
        message: 'Removed from your wishlist'
      });
    } else {
      await Wishlist.create({ user: req.user._id, book: bookId });
      return res.status(201).json({
        success: true,
        isWishlisted: true,
        message: 'Added to your wishlist'
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWishlist,
  toggleWishlist
};
