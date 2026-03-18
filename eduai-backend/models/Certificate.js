const mongoose = require('mongoose');

const CertificateSchema = new mongoose.Schema(
  {
    certificateId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String, required: true, trim: true },
    userEmail: { type: String, trim: true, lowercase: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    score: { type: Number },
    issuedAt: { type: Date, default: Date.now },
    verificationStatus: { type: String, enum: ['verified'], default: 'verified' },
    verifiedBy: { type: String, default: 'EduAI Platform', trim: true },
    verificationSignature: { type: String, default: 'EduAI Verified Signature', trim: true },
    signerName: { type: String, default: 'EduAI Team', trim: true },
    signatureImageUrl: { type: String, default: '', trim: true },
    signedAt: { type: Date, default: Date.now },
  },
  {
    collection: 'certificates',
    timestamps: true,
  }
);

CertificateSchema.index({ certificateId: 1 }, { unique: true });
CertificateSchema.index({ user: 1, course: 1 });
CertificateSchema.index({ issuedAt: -1 });

module.exports = mongoose.model('Certificate', CertificateSchema);
