const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/config');

function generateToken(payload, expires = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expires });
}

// Support both:
// - const generateToken = require('./generateToken')
// - const { generateToken } = require('./generateToken')
module.exports = generateToken;
module.exports.generateToken = generateToken;
