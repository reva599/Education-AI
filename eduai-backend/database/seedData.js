const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

const seedAdmin = async () => {
  try {
    const email = String(process.env.ADMIN_EMAIL || 'admin@eduai.local').trim().toLowerCase();
    const password = String(process.env.ADMIN_PASSWORD || 'password123');
    const name = String(process.env.ADMIN_NAME || 'Super Admin').trim() || 'Super Admin';

    const existing = await Admin.findOne({ email });
    if (existing) return;
    const hashed = await bcrypt.hash(password, 10);
    await Admin.create({ name, email, password: hashed, role: 'admin' });
    console.log(`Seeded admin user: ${email}`);
  } catch (err) {
    console.error('Seed error', err);
  }
};

module.exports = { seedAdmin };
