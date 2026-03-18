const mongoose = require('mongoose');
const logger = require('../utils/logger');
const { MONGO_URI, MONGO_DIRECT_URI } = require('../config/config');

const CONNECT_OPTIONS = {
  // Fail fast on unreachable DB hosts while keeping startup responsive
  serverSelectionTimeoutMS: 10000,
};

function isSrvDnsError(err) {
  const msg = err?.message || '';
  return msg.includes('querySrv') || msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED');
}

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI, CONNECT_OPTIONS);
    logger.info('MongoDB connected: db=%s host=%s', mongoose.connection.name, mongoose.connection.host);
  } catch (err) {
    // Some networks block SRV DNS lookups used by mongodb+srv URIs.
    // If a direct URI is configured, retry with it automatically.
    const shouldTryDirect =
      typeof MONGO_URI === 'string' &&
      MONGO_URI.startsWith('mongodb+srv://') &&
      Boolean(MONGO_DIRECT_URI) &&
      isSrvDnsError(err);

    if (shouldTryDirect) {
      try {
        logger.warn('MongoDB SRV lookup failed; retrying with MONGODB_DIRECT_URI fallback');
        await mongoose.connect(MONGO_DIRECT_URI, CONNECT_OPTIONS);
        logger.info('MongoDB connected (direct URI fallback): db=%s host=%s', mongoose.connection.name, mongoose.connection.host);
        return;
      } catch (fallbackErr) {
        logger.error('MongoDB direct URI fallback failed: %s', fallbackErr.message);
      }
    }

    logger.error('MongoDB connection error: %s', err.message);
    // In production we want the process to fail fast so the issue is addressed.
    // In development/testing, don't exit - allow the server to start so frontend
    // can run and return informative errors. This helps when Atlas SRV/DNS
    // lookups fail in restricted network environments.
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

module.exports = connectDB;
