const { v4: uuidv4 } = require('uuid');

function normalizeText(value, fallback = '') {
  const text = String(value || '').trim();
  return text || fallback;
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeScore(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
}

/**
 * Create one certificate per user+course. If it already exists, return it.
 */
async function issueCertificate(CertificateModel, payload = {}) {
  const userId = payload.userId || null;
  const courseId = payload.courseId || payload.course;
  if (!courseId) throw new Error('Course id is required for certificate issuing');

  const userEmail = normalizeEmail(payload.userEmail);
  const existingQuery = userId
    ? { user: userId, course: courseId }
    : { userEmail, course: courseId };

  const existing = await CertificateModel.findOne(existingQuery);
  if (existing) {
    return { certificate: existing, created: false };
  }

  const certificate = await CertificateModel.create({
    certificateId: uuidv4(),
    user: userId || undefined,
    userName: normalizeText(payload.userName, 'Learner'),
    userEmail,
    course: courseId,
    score: normalizeScore(payload.score),
    issuedAt: payload.issuedAt || new Date(),
    verificationStatus: 'verified',
    verifiedBy: normalizeText(payload.verifiedBy, 'EduAI Platform'),
    verificationSignature: normalizeText(payload.verificationSignature, 'EduAI Verified Signature'),
    signerName: normalizeText(payload.signerName, 'EduAI Team'),
    signatureImageUrl: normalizeText(payload.signatureImageUrl),
    signedAt: payload.signedAt || new Date(),
  });

  return { certificate, created: true };
}

module.exports = {
  issueCertificate,
};
