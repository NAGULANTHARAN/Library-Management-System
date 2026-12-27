const crypto = require('crypto');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Counter = require('../models/Counter');

const generateStrongTempPassword = (length = 16) => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)]
  ];

  for (let i = chars.length; i < length; i++) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
};

const ensureDefaultUser = async ({ name, email, role, prefix, envPassword }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    return { status: 'exists', user: existing, tempPassword: null };
  }

  const tempPassword = (envPassword || '').trim() || generateStrongTempPassword(16);
  const memberId = await Counter.getNextSequence('memberId', prefix, 4);

  const created = await User.create({
    memberId,
    name,
    fullName: name,
    email: normalizedEmail,
    username: normalizedEmail.split('@')[0],
    password: tempPassword,
    role,
    status: 'active',
    isActive: true,
    isEmailVerified: true,
    mustChangePassword: true
  });

  return { status: 'created', user: created, tempPassword };
};

const seedDefaultAccounts = async () => {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@library.com').toLowerCase().trim();
  const userEmail = (process.env.SEED_USER_EMAIL || 'user@library.com').toLowerCase().trim();

  const adminResult = await ensureDefaultUser({
    name: 'Library Admin',
    email: adminEmail,
    role: 'admin',
    prefix: 'LIB-ADM',
    envPassword: process.env.SEED_ADMIN_PASSWORD
  });

  const userResult = await ensureDefaultUser({
    name: 'Library User',
    email: userEmail,
    role: 'user',
    prefix: 'LIB-USR',
    envPassword: process.env.SEED_USER_PASSWORD
  });

  return { adminResult, userResult };
};

if (require.main === module) {
  (async () => {
    await connectDB();
    const { adminResult, userResult } = await seedDefaultAccounts();

    console.log(JSON.stringify({
      admin: {
        status: adminResult.status,
        email: adminResult.user.email,
        role: adminResult.user.role,
        mustChangePassword: adminResult.user.mustChangePassword,
        ...(adminResult.tempPassword ? { temporaryPassword: adminResult.tempPassword } : {})
      },
      user: {
        status: userResult.status,
        email: userResult.user.email,
        role: userResult.user.role,
        mustChangePassword: userResult.user.mustChangePassword,
        ...(userResult.tempPassword ? { temporaryPassword: userResult.tempPassword } : {})
      }
    }, null, 2));

    await connectDB.disconnectDB();
    process.exit(0);
  })().catch(async (err) => {
    console.error('Seed users error:', err.message);
    await connectDB.disconnectDB().catch(() => {});
    process.exit(1);
  });
}

module.exports = { seedDefaultAccounts, ensureDefaultUser, generateStrongTempPassword };
