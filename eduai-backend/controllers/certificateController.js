const Certificate = require('../models/Certificate');
const User = require('../models/User');
const { issueCertificate } = require('../utils/certificateIssuer');
const {
  CERTIFICATE_VERIFIED_BY,
  CERTIFICATE_SIGNATURE,
  CERTIFICATE_SIGNER_NAME,
  CERTIFICATE_SIGNATURE_IMAGE_URL,
} = require('../config/config');

exports.generateCertificate = async (req, res) => {
  try {
    const { userName, userEmail, userId, course, score } = req.body || {};
    let resolvedName = userName;
    let resolvedEmail = userEmail;

    if (userId) {
      const user = await User.findById(userId).select('_id name email');
      if (user) {
        resolvedName = resolvedName || user.name;
        resolvedEmail = resolvedEmail || user.email;
      }
    }

    const result = await issueCertificate(Certificate, {
      userId,
      userName: resolvedName,
      userEmail: resolvedEmail,
      courseId: course,
      score,
      verifiedBy: CERTIFICATE_VERIFIED_BY,
      verificationSignature: CERTIFICATE_SIGNATURE,
      signerName: CERTIFICATE_SIGNER_NAME,
      signatureImageUrl: CERTIFICATE_SIGNATURE_IMAGE_URL,
    });

    const cert = await Certificate.findById(result.certificate._id).populate('course user', 'title name email');
    res.status(result.created ? 201 : 200).json({
      message: result.created ? 'Certificate issued successfully' : 'Certificate already exists for this user and course',
      certificate: cert,
      created: result.created,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getCertificates = async (req, res) => {
  try {
    const auth = req.auth || {};

    if (auth.role === 'admin') {
      const certs = await Certificate.find()
        .populate('course', 'title')
        .populate('user', 'name email')
        .sort({ issuedAt: -1, createdAt: -1 });
      return res.json(certs);
    }

    if (auth.userType !== 'student' || !auth.userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const user = await User.findById(auth.userId).select('_id name email completedCourses');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.name) {
      await Certificate.updateMany(
        {
          $and: [
            { $or: [{ user: user._id }, { userEmail: user.email }] },
            { $or: [{ userName: { $exists: false } }, { userName: null }, { userName: '' }, { userName: 'Learner' }] },
          ],
        },
        { $set: { userName: user.name } }
      );
    }

    // Backfill certificates for already-completed courses that were completed before auto-issuing was added.
    const completedEntries = Array.isArray(user.completedCourses) ? user.completedCourses : [];
    for (const entry of completedEntries) {
      if (!entry?.course) continue;
      await issueCertificate(Certificate, {
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        courseId: entry.course,
        issuedAt: entry.completedAt || new Date(),
        signedAt: entry.completedAt || new Date(),
        verifiedBy: CERTIFICATE_VERIFIED_BY,
        verificationSignature: CERTIFICATE_SIGNATURE,
        signerName: CERTIFICATE_SIGNER_NAME,
        signatureImageUrl: CERTIFICATE_SIGNATURE_IMAGE_URL,
      });
    }

    const certs = await Certificate.find({
      $or: [{ user: user._id }, { userEmail: user.email }],
    })
      .populate('course', 'title')
      .sort({ issuedAt: -1, createdAt: -1 });

    return res.json(certs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
