const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/config');

function readBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.split(' ')[1];
}

function decodeBearerToken(req) {
  const token = readBearerToken(req);
  if (!token) return null;
  return jwt.verify(token, JWT_SECRET);
}

exports.protectAny = (req, res, next) => {
  try {
    const decoded = decodeBearerToken(req);
    if (!decoded) return res.status(401).json({ message: 'Not authorized' });
    req.auth = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token invalid' });
  }
};

exports.protectAdmin = (req, res, next) => {
  try {
    const decoded = decodeBearerToken(req);
    if (!decoded) return res.status(401).json({ message: 'Not authorized' });
    if (decoded.role !== 'admin' || !decoded.id) return res.status(403).json({ message: 'Forbidden' });
    req.adminId = decoded.id;
    req.adminRole = decoded.role;
    req.auth = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token invalid' });
  }
};

exports.protectUser = (req, res, next) => {
  try {
    const decoded = decodeBearerToken(req);
    if (!decoded) return res.status(401).json({ message: 'Not authorized' });
    if (decoded.userType !== 'student' || !decoded.userId) return res.status(403).json({ message: 'Forbidden' });
    req.userId = decoded.userId;
    req.userType = decoded.userType;
    req.auth = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token invalid' });
  }
};
