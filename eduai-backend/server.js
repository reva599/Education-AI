require('express-async-errors');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./database/db');
const { seedAdmin } = require('./database/seedData');
const { PORT } = require('./config/config');
const logger = require('./utils/logger');

// Connect to DB only when not running tests to allow unit tests to mock DB
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => seedAdmin()).catch((err) => logger.error('DB bootstrap failed: %s', err.message));
}

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '8mb' }));

// basic rate limiting
const limiter = rateLimit({ windowMs: 60 * 1000, max: 120 });
app.use(limiter);

// Routes
app.use('/api/courses', require('./routes/courseRoutes'));
app.use('/api/quizzes', require('./routes/quizRoutes'));
app.use('/api/certificates', require('./routes/certificateRoutes'));
app.use('/api/tutor', require('./routes/tutorRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/auth', require('./routes/adminAuthRoutes'));
app.use('/api/auth/user', require('./routes/userAuthRoutes'));

app.get('/', (req, res) => res.send({ status: 'EduAI backend running' }));

// Health-check endpoint: returns 200 when app and DB are ready, 503 if DB is not connected
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState; // 0 = disconnected, 1 = connected
  if (dbState === 1) {
    return res.json({
      status: 'ok',
      db: 'connected',
      dbName: mongoose.connection.name,
      dbHost: mongoose.connection.host
    });
  }
  return res.status(503).json({ status: 'error', message: 'Database unavailable', dbState });
});

// Centralized error handler
app.use((err, req, res, next) => {
  logger.error(err);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ message });
});

// Export app for testing. Start server only when run directly.
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
