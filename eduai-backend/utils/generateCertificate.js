const { v4: uuidv4 } = require('uuid');

async function generateCertificate(CertificateModel, { userName, userEmail, courseId, score }) {
  const certificateId = uuidv4();
  const cert = await CertificateModel.create({
    certificateId,
    userName,
    userEmail,
    course: courseId,
    score
  });
  return cert;
}

module.exports = generateCertificate;
