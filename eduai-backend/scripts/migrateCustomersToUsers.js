const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const SRV_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const DIRECT_URI = process.env.MONGODB_DIRECT_URI || process.env.MONGO_DIRECT_URI;

const apply = process.argv.includes('--apply');
const archive = process.argv.includes('--archive');
const sourceArg = process.argv.find((a) => a.startsWith('--source='));
const sourceCollection = sourceArg ? sourceArg.split('=')[1] : 'customers';

function isSrvDnsError(err) {
  const msg = err?.message || '';
  return msg.includes('querySrv') || msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED');
}

async function connectWithFallback() {
  const options = { serverSelectionTimeoutMS: 10000 };
  try {
    await mongoose.connect(SRV_URI, options);
    return { mode: 'srv', srvError: null };
  } catch (err) {
    if (SRV_URI?.startsWith('mongodb+srv://') && DIRECT_URI && isSrvDnsError(err)) {
      await mongoose.connect(DIRECT_URI, options);
      return { mode: 'direct-fallback', srvError: err.message };
    }
    throw err;
  }
}

function isBcryptHash(passwordValue) {
  return /^\$2[aby]\$\d{2}\$/.test(String(passwordValue || ''));
}

function normalizeSourceDoc(doc) {
  const emailRaw = doc.email || doc.userEmail || doc.mail || doc.username || '';
  const email = String(emailRaw).trim().toLowerCase();
  const nameRaw = doc.name || doc.fullName || doc.username || 'Member';
  const name = String(nameRaw).trim();
  const passwordRaw = doc.password || doc.passwordHash || doc.hash || '';
  const createdAtValue = doc.createdAt ? new Date(doc.createdAt) : new Date();

  return {
    email,
    name: name || 'Member',
    password: String(passwordRaw || ''),
    createdAt: Number.isNaN(createdAtValue.valueOf()) ? new Date() : createdAtValue,
  };
}

async function main() {
  if (!SRV_URI && !DIRECT_URI) {
    throw new Error('No Mongo URI configured. Set MONGODB_URI and optionally MONGODB_DIRECT_URI.');
  }

  const conn = await connectWithFallback();
  const db = mongoose.connection.db;

  const sourceExists = (await db.listCollections({ name: sourceCollection }).toArray()).length > 0;
  if (!sourceExists) {
    console.log(
      JSON.stringify(
        {
          connected: true,
          mode: conn.mode,
          srvError: conn.srvError,
          dbName: mongoose.connection.name,
          sourceCollection,
          status: 'no-op',
          reason: `Collection "${sourceCollection}" does not exist`,
        },
        null,
        2
      )
    );
    await mongoose.disconnect();
    return;
  }

  const sourceDocs = await db.collection(sourceCollection).find({}).toArray();
  const usersCollection = db.collection('users');

  let skippedMissingEmail = 0;
  let skippedMissingPassword = 0;
  let passwordRehashNeeded = 0;
  const normalized = [];

  for (const doc of sourceDocs) {
    const row = normalizeSourceDoc(doc);
    if (!row.email) {
      skippedMissingEmail += 1;
      continue;
    }
    if (!row.password) {
      skippedMissingPassword += 1;
      continue;
    }
    if (!isBcryptHash(row.password)) passwordRehashNeeded += 1;
    normalized.push(row);
  }

  if (!apply) {
    console.log(
      JSON.stringify(
        {
          connected: true,
          mode: conn.mode,
          srvError: conn.srvError,
          dbName: mongoose.connection.name,
          sourceCollection,
          targetCollection: 'users',
          dryRun: true,
          sourceCount: sourceDocs.length,
          preparedCount: normalized.length,
          skippedMissingEmail,
          skippedMissingPassword,
          passwordRehashNeeded,
          sampleEmails: normalized.slice(0, 5).map((r) => r.email),
          nextStep: 'Run with --apply to execute migration',
        },
        null,
        2
      )
    );
    await mongoose.disconnect();
    return;
  }

  let inserted = 0;
  let updated = 0;
  let rehashed = 0;

  for (const row of normalized) {
    let password = row.password;
    if (!isBcryptHash(password)) {
      password = await bcrypt.hash(password, 10);
      rehashed += 1;
    }

    const result = await usersCollection.updateOne(
      { email: row.email },
      {
        $set: {
          name: row.name,
          email: row.email,
          password,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: row.createdAt,
        },
      },
      { upsert: true }
    );

    if (result.upsertedCount > 0) inserted += 1;
    else if (result.modifiedCount > 0) updated += 1;
  }

  let archiveTo = null;
  if (archive) {
    archiveTo = `${sourceCollection}_legacy_${new Date().toISOString().replace(/[:.]/g, '-')}`;
    await db.collection(sourceCollection).rename(archiveTo, { dropTarget: false });
  }

  console.log(
    JSON.stringify(
      {
        connected: true,
        mode: conn.mode,
        srvError: conn.srvError,
        dbName: mongoose.connection.name,
        sourceCollection,
        targetCollection: 'users',
        applied: true,
        sourceCount: sourceDocs.length,
        preparedCount: normalized.length,
        skippedMissingEmail,
        skippedMissingPassword,
        inserted,
        updated,
        rehashed,
        archiveTo,
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Migration failed:', err.message);
  try {
    await mongoose.disconnect();
  } catch (_) {}
  process.exit(1);
});
