const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDb = require('../src/config/db');
const User = require('../src/models/User');

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  await connectDb();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) return console.log('That email already exists, nothing changed');
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.create({ name: 'Admin', email, passwordHash, role: 'admin' });
  console.log('Admin created');
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
