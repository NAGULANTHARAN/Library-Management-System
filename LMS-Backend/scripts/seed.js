const dotenv = require('dotenv');
const connectDB = require('../config/db');
const Settings = require('../models/Settings');
const Category = require('../models/Category');
const Book = require('../models/Book');
const { seedDefaultAccounts } = require('./seedUsers');

dotenv.config();

const seedDatabase = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.error('MONGODB_URI is missing in .env');
      process.exit(1);
    }

    console.log('Connecting to MongoDB Atlas...');
    await connectDB();
    console.log('Connected to MongoDB Atlas successfully.');

    // 1. Seed or Verify Admin & Default User Accounts (never overwrites existing passwords)
    const { adminResult, userResult } = await seedDefaultAccounts();
    console.log(`[SEED ${adminResult.status.toUpperCase()}]: Admin (${adminResult.user.email})`);
    console.log(`[SEED ${userResult.status.toUpperCase()}]: User (${userResult.user.email})`);

    // 3. Seed Default System Settings
    let settings = await Settings.findOne({ key: 'default_settings' });
    if (!settings) {
      await Settings.create({
        key: 'default_settings',
        libraryName: 'Athenaeum Digital Library',
        borrowingPeriodDays: 14,
        maxActiveBooksPerUser: 5,
        overdueFinePerDay: 5,
        reservationExpiryDays: 3
      });
      console.log('[SEED SUCCESS]: Default system settings initialized.');
    }

    // 4. Seed Standard Categories
    const defaultCategories = [
      { name: 'Technology', description: 'Computing, Artificial Intelligence, and Software Engineering', icon: 'Cpu' },
      { name: 'Fiction', description: 'Novels, Literature, and Creative Storytelling', icon: 'Book' },
      { name: 'Business', description: 'Economics, Entrepreneurship, and Leadership', icon: 'Briefcase' },
      { name: 'Science', description: 'Physics, Biology, Astronomy, and Natural Sciences', icon: 'Atom' },
      { name: 'History', description: 'World History, Civilizations, and Biographies', icon: 'Landmark' },
      { name: 'Self Development', description: 'Personal Growth, Psychology, and Productivity', icon: 'Compass' }
    ];

    for (const cat of defaultCategories) {
      const exists = await Category.findOne({ name: cat.name });
      if (!exists) {
        await Category.create(cat);
      }
    }
    console.log('[SEED SUCCESS]: Core categories verified.');

    // 5. Seed Initial Real Books (if catalog is empty)
    const bookCount = await Book.countDocuments();
    if (bookCount === 0) {
      const techCat = await Category.findOne({ name: 'Technology' });
      const bizCat = await Category.findOne({ name: 'Business' });
      const fctCat = await Category.findOne({ name: 'Fiction' });

      const initialBooks = [
        {
          bookId: 'LIB-BK-0001',
          title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
          author: 'Robert C. Martin',
          category: techCat ? techCat._id : null,
          categoryName: 'Technology',
          isbn: '9780132350884',
          isbn13: '9780132350884',
          publisher: 'Prentice Hall',
          publishedDate: '2008-08-01',
          numberOfPages: 464,
          description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees.',
          coverImage: 'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg',
          totalCopies: 5,
          availableCopies: 5,
          borrowedCopies: 0,
          shelfLocation: 'Shelf T-101',
          bookStatus: 'Available',
          averageRating: 4.7
        },
        {
          bookId: 'LIB-BK-0002',
          title: 'The Pragmatic Programmer: Your Journey to Mastery',
          author: 'David Thomas, Andrew Hunt',
          category: techCat ? techCat._id : null,
          categoryName: 'Technology',
          isbn: '9780135957059',
          isbn13: '9780135957059',
          publisher: 'Addison-Wesley',
          publishedDate: '2019-09-13',
          numberOfPages: 352,
          description: 'One of the most significant books on modern software craftsmanship and engineering ethics.',
          coverImage: 'https://covers.openlibrary.org/b/isbn/9780135957059-M.jpg',
          totalCopies: 4,
          availableCopies: 4,
          borrowedCopies: 0,
          shelfLocation: 'Shelf T-102',
          bookStatus: 'Available',
          averageRating: 4.8
        },
        {
          bookId: 'LIB-BK-0003',
          title: 'Atomic Habits: An Easy & Proven Way to Build Good Habits',
          author: 'James Clear',
          category: bizCat ? bizCat._id : null,
          categoryName: 'Business',
          isbn: '9780735211292',
          isbn13: '9780735211292',
          publisher: 'Avery',
          publishedDate: '2018-10-16',
          numberOfPages: 320,
          description: 'A supremely practical framework for improving every day through tiny behavioral changes.',
          coverImage: 'https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg',
          totalCopies: 6,
          availableCopies: 6,
          borrowedCopies: 0,
          shelfLocation: 'Shelf B-201',
          bookStatus: 'Available',
          averageRating: 4.9
        },
        {
          bookId: 'LIB-BK-0004',
          title: 'To Kill a Mockingbird',
          author: 'Harper Lee',
          category: fctCat ? fctCat._id : null,
          categoryName: 'Fiction',
          isbn: '9780061120084',
          isbn13: '9780061120084',
          publisher: 'Harper Perennial',
          publishedDate: '2006-05-23',
          numberOfPages: 336,
          description: 'The unforgettable novel of a childhood in a sleepy Southern town and the crisis of conscience that rocked it.',
          coverImage: 'https://covers.openlibrary.org/b/isbn/9780061120084-M.jpg',
          totalCopies: 3,
          availableCopies: 3,
          borrowedCopies: 0,
          shelfLocation: 'Shelf F-301',
          bookStatus: 'Available',
          averageRating: 4.6
        }
      ];

      await Book.insertMany(initialBooks);
      console.log('[SEED SUCCESS]: Initial library catalog books seeded.');
    }

    console.log('\n=======================================');
    console.log(' DATABASE SEEDING COMPLETED SUCCESSFULLY ');
    console.log('=======================================\n');

    await connectDB.disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Database seeding error:', error.message);
    process.exit(1);
  }
};

seedDatabase();
