const bcrypt = require('bcryptjs');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@library.com').toLowerCase().trim();
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      return existingAdmin;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(
      process.env.ADMIN_PASSWORD || 'Admin',
      salt
    );

    const admin = await User.create({
      name: process.env.ADMIN_NAME || 'Library Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      isActive: true
    });

    console.log(`[Admin Seed]: Initial Admin account created (${admin.email})`);
    return admin;
  } catch (error) {
    console.error(`[Admin Seed Error]: ${error.message}`);
    return null;
  }
};

// If run directly from CLI
if (require.main === module) {
  require('dotenv').config();
  const mongoose = require('mongoose');
  mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
      await seedAdmin();
      console.log('Admin seeding process finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding connection error:', err.message);
      process.exit(1);
    });
}

module.exports = seedAdmin;
