const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const bcrypt = require('bcryptjs');
const { resolveProfileImageUrl, toPublicUser } = require('../utils/userProfile');

exports.register = async (req, res) => {
  const { name, email, password, profileImageUrl } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedName = String(name || '').trim();

  try {
    // Check if user exists
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
      profileImageUrl: resolveProfileImageUrl(profileImageUrl, normalizedName, normalizedEmail),
    });
    await user.save();

    res.status(201).json({ message: 'Registration successful', user: toPublicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  try {
    const userQuery = User.findOne({ email: normalizedEmail });
    const user = typeof userQuery?.select === 'function'
      ? await userQuery.select('+password')
      : await userQuery;
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid email or password' });

    const token = generateToken({ userId: user._id, userType: 'student' });
    res.json({ 
      token, 
      user: toPublicUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  const { profileImageUrl } = req.body || {};

  try {
    const user = await User.findById(req.userId).select('_id name email profileImageUrl createdAt updatedAt');
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.profileImageUrl = resolveProfileImageUrl(profileImageUrl, user.name, user.email);
    await user.save();

    res.json({ message: 'Profile updated successfully', user: toPublicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
