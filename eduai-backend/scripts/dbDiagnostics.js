const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');

// Load backend env reliably even when this script is run from another cwd.
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;
const SRV_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const DIRECT_URI = process.env.MONGODB_DIRECT_URI || process.env.MONGO_DIRECT_URI;

function isSrvDnsError(err) {
  const msg = err?.message || '';
  return msg.includes('querySrv') || msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED');
}

async function connectWithFallback() {
  const options = { serverSelectionTimeoutMS: 10000 };
  try {
    await mongoose.connect(SRV_URI, options);
    return { mode: 'srv' };
  } catch (err) {
    if (SRV_URI?.startsWith('mongodb+srv://') && DIRECT_URI && isSrvDnsError(err)) {
      await mongoose.connect(DIRECT_URI, options);
      return { mode: 'direct-fallback', srvError: err.message };
    }
    throw err;
  }
}

async function checkApiHealth() {
  try {
    const res = await fetch(`http://localhost:${PORT}/api/health`);
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
}

async function main() {
  if (!SRV_URI && !DIRECT_URI) {
    console.error('No Mongo URI configured. Set MONGODB_URI and optionally MONGODB_DIRECT_URI.');
    process.exit(1);
  }

  const conn = await connectWithFallback();
  const recentUsers = await User.find({})
    .sort({ createdAt: -1 })
    .limit(5)
    .select('email createdAt')
    .lean();
  const totalUsers = await User.countDocuments();
  const health = await checkApiHealth();

  console.log(
    JSON.stringify(
      {
        connected: true,
        mode: conn.mode,
        srvError: conn.srvError || null,
        dbName: mongoose.connection.name,
        dbHost: mongoose.connection.host,
        totalUsers,
        recentUsers,
        apiHealth: health,
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('DB diagnostics failed:', err.message);
  try {
    await mongoose.disconnect();
  } catch (_) {}
  process.exit(1);
});
