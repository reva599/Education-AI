const path = require('path');
const dotenv = require('dotenv');

// Always resolve env relative to backend folder, regardless of process cwd.
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isTest = process.env.NODE_ENV === 'test';
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && !isTest) {
  throw new Error('JWT_SECRET is required. Set it in eduai-backend/.env');
}

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/eduai',
  MONGO_DIRECT_URI: process.env.MONGODB_DIRECT_URI || process.env.MONGO_DIRECT_URI || '',
  JWT_SECRET: jwtSecret || 'test_jwt_secret',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  CERTIFICATE_VERIFIED_BY: process.env.CERTIFICATE_VERIFIED_BY || 'EduAI Platform',
  CERTIFICATE_SIGNATURE: process.env.CERTIFICATE_SIGNATURE || 'EduAI Verified Signature',
  CERTIFICATE_SIGNER_NAME: process.env.CERTIFICATE_SIGNER_NAME || 'EduAI Team',
  CERTIFICATE_SIGNATURE_IMAGE_URL: process.env.CERTIFICATE_SIGNATURE_IMAGE_URL || '',
};
