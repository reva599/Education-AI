// Additional explicit admin guard to use after token verification middleware.
module.exports = (req, res, next) => {
  if (!req.adminRole || req.adminRole !== 'admin') return res.status(403).json({ message: 'Forbidden' });
  next();
};
