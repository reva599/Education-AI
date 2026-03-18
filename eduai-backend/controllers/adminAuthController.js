const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

exports.login = async (req, res, next) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
  try {
    const adminQuery = Admin.findOne({ email: normalizedEmail });
    const admin = typeof adminQuery?.select === 'function'
      ? await adminQuery.select('+password')
      : await adminQuery;
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });
    const token = generateToken({ id: admin._id, role: admin.role });
    res.json({ token, admin: { id: admin._id, name: admin.name, email: admin.email } });
  } catch (err) {
    next(err);
  }
};

exports.verify = async (req, res) => {
  const payload = req.auth || {};
  if (payload.role === 'admin') {
    return res.json({ valid: true, userType: 'admin', payload });
  }
  if (payload.userType === 'student') {
    return res.json({ valid: true, userType: 'student', payload });
  }
  return res.status(403).json({ valid: false, message: 'Forbidden' });
};
