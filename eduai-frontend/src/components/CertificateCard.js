import React, { useState } from 'react';
import { formatDate } from '../utils/helpers';

function safeFileName(value) {
  return String(value || 'certificate')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function toReadableDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString();
}

function toBadgeDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

function toLabelCase(value) {
  const text = String(value || '').trim();
  if (!text) return 'Verified';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function fitFontSize(doc, text, maxWidth, startingSize, minSize) {
  let size = startingSize;
  doc.setFontSize(size);

  while (size > minSize && doc.getTextWidth(String(text || '')) > maxWidth) {
    size -= 1;
    doc.setFontSize(size);
  }

  return size;
}

function clampWrappedLines(doc, text, maxWidth, maxLines) {
  const input = String(text || '').trim();
  if (!input) return ['N/A'];

  let lines = doc.splitTextToSize(input, maxWidth);
  if (lines.length <= maxLines) return lines;

  lines = lines.slice(0, maxLines);
  let last = String(lines[maxLines - 1] || '');
  while (last.length > 0 && doc.getTextWidth(`${last}...`) > maxWidth) {
    last = last.slice(0, -1);
  }
  lines[maxLines - 1] = `${last.trim()}...`;
  return lines;
}

function loadImageAsDataUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Could not create image context'));
        return;
      }
      context.drawImage(image, 0, 0);
      resolve({
        dataUrl: canvas.toDataURL('image/png'),
        width: image.width,
        height: image.height,
      });
    };
    image.onerror = () => reject(new Error('Could not load signature image'));
    image.src = url;
  });
}

export default function CertificateCard({ cert }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const courseTitle = cert?.course?.title || cert?.course || 'Unknown course';
  const issuedLabel = cert?.issuedAt || cert?.createdAt ? formatDate(cert.issuedAt || cert.createdAt) : 'N/A';
  const verifiedBy = cert?.verifiedBy || 'EduAI Platform';
  const signature = cert?.verificationSignature || cert?.signerName || 'EduAI Verified Signature';
  const signerName = cert?.signerName || 'EduAI Team';
  const signatureImageUrl = cert?.signatureImageUrl || '';
  const verificationState = cert?.verificationStatus || 'verified';
  const certificateId = cert?.certificateId || cert?._id || 'N/A';
  const learnerName = cert?.userName || 'Learner';
  const issuedDate = toReadableDate(cert?.issuedAt || cert?.createdAt);
  const issuedBadgeDate = toBadgeDate(cert?.issuedAt || cert?.createdAt);

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError('');

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const width = doc.internal.pageSize.getWidth();
      const height = doc.internal.pageSize.getHeight();
      const outerMargin = 26;
      const innerMargin = 36;
      const centerX = width / 2;
      const navy = [14, 43, 77];
      const gold = [188, 150, 82];
      const slate = [69, 95, 121];

      doc.setFillColor(249, 248, 244);
      doc.rect(0, 0, width, height, 'F');

      doc.setDrawColor(...navy);
      doc.setLineWidth(2.8);
      doc.roundedRect(outerMargin, outerMargin, width - outerMargin * 2, height - outerMargin * 2, 20, 20, 'S');

      doc.setDrawColor(...gold);
      doc.setLineWidth(1.1);
      doc.roundedRect(
        outerMargin + 10,
        outerMargin + 10,
        width - (outerMargin + 10) * 2,
        height - (outerMargin + 10) * 2,
        16,
        16,
        'S'
      );

      doc.setFillColor(...navy);
      doc.roundedRect(innerMargin + 12, 44, width - (innerMargin + 12) * 2, 46, 8, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('EduAI Platform', centerX, 73, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.text('Official Verified Certificate', centerX, 90, { align: 'center' });

      doc.setDrawColor(...gold);
      doc.setLineWidth(2);
      doc.line(innerMargin + 16, 108, innerMargin + 168, 108);
      doc.line(width - innerMargin - 168, 108, width - innerMargin - 16, 108);

      doc.setTextColor(...navy);
      doc.setFont('times', 'bold');
      doc.setFontSize(46);
      doc.text('Certificate of Completion', centerX, 170, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(18);
      doc.text('This is to certify that', centerX, 216, { align: 'center' });

      doc.setFont('times', 'bold');
      const learnerFont = fitFontSize(doc, learnerName, width - 220, 44, 30);
      doc.setFontSize(learnerFont);
      doc.text(learnerName, centerX, 267, { align: 'center' });

      const learnerNameWidth = doc.getTextWidth(learnerName);
      doc.setDrawColor(...gold);
      doc.setLineWidth(1.2);
      doc.line(centerX - learnerNameWidth / 2 - 10, 278, centerX + learnerNameWidth / 2 + 10, 278);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(16);
      doc.setTextColor(...slate);
      doc.text('for successfully completing the professional course', centerX, 308, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...navy);
      let courseFont = 30;
      let wrappedCourseTitle = [];
      while (courseFont >= 22) {
        doc.setFontSize(courseFont);
        wrappedCourseTitle = clampWrappedLines(doc, courseTitle, width - 240, 3);
        if (wrappedCourseTitle.length <= 3) break;
        courseFont -= 1;
      }
      doc.setFontSize(courseFont);
      doc.text(wrappedCourseTitle, centerX, 348, { align: 'center', lineHeightFactor: 1.24 });

      const footerY = 436;
      const footerHeight = 116;
      const leftBox = { x: 58, y: footerY, w: 284, h: footerHeight };
      const rightBox = { x: width - 342, y: footerY, w: 284, h: footerHeight };

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(214, 224, 233);
      doc.setLineWidth(1);
      doc.roundedRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h, 10, 10, 'FD');
      doc.roundedRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h, 10, 10, 'FD');

      doc.setTextColor(...navy);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Certificate Details', leftBox.x + 14, leftBox.y + 20);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.text(`Certificate ID: ${certificateId}`, leftBox.x + 14, leftBox.y + 44);
      doc.text(`Issued on: ${issuedDate}`, leftBox.x + 14, leftBox.y + 64);
      doc.text(`Verification: ${toLabelCase(verificationState)}`, leftBox.x + 14, leftBox.y + 84);
      doc.text(`Course: ${courseTitle}`, leftBox.x + 14, leftBox.y + 104, {
        maxWidth: leftBox.w - 28,
      });

      doc.setTextColor(...navy);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Digitally Signed', rightBox.x + 14, rightBox.y + 20);

      const signatureLineY = rightBox.y + 66;
      if (signatureImageUrl) {
        try {
          const signatureAsset = await loadImageAsDataUrl(signatureImageUrl);
          const targetW = 150;
          const targetH = 34;
          const ratio = signatureAsset.width / signatureAsset.height;
          let drawW = targetW;
          let drawH = targetH;
          if (ratio > targetW / targetH) {
            drawH = drawW / ratio;
          } else {
            drawW = drawH * ratio;
          }
          const signatureX = rightBox.x + 14;
          const signatureY = rightBox.y + 26 + (targetH - drawH) / 2;
          doc.addImage(signatureAsset.dataUrl, 'PNG', signatureX, signatureY, drawW, drawH, undefined, 'FAST');
        } catch (_) {
          doc.setFont('times', 'italic');
          doc.setFontSize(17);
          doc.text(signature, rightBox.x + 14, rightBox.y + 52);
        }
      } else {
        doc.setFont('times', 'italic');
        doc.setFontSize(17);
        doc.text(signature, rightBox.x + 14, rightBox.y + 52);
      }

      doc.setDrawColor(190, 206, 218);
      doc.setLineWidth(1);
      doc.line(rightBox.x + 14, signatureLineY, rightBox.x + rightBox.w - 14, signatureLineY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('Authorized Signature', rightBox.x + 14, rightBox.y + 80);
      doc.text(`Signer: ${signerName}`, rightBox.x + 14, rightBox.y + 96);
      doc.text(`Verified by: ${verifiedBy}`, rightBox.x + 14, rightBox.y + 111);

      const sealX = centerX;
      const sealY = footerY + 58;
      doc.setFillColor(230, 240, 247);
      doc.setDrawColor(...navy);
      doc.setLineWidth(1.5);
      doc.circle(sealX, sealY, 34, 'FD');
      doc.setDrawColor(...gold);
      doc.setLineWidth(1);
      doc.circle(sealX, sealY, 28, 'S');
      doc.setTextColor(...navy);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('VERIFIED', sealX, sealY - 3, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(issuedBadgeDate, sealX, sealY + 12, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(110, 126, 143);
      doc.text('This certificate is digitally generated and valid without physical stamp.', centerX, height - 36, {
        align: 'center',
      });

      doc.save(`${safeFileName(courseTitle)}-${safeFileName(learnerName)}-certificate.pdf`);
    } catch (err) {
      setDownloadError(err?.message || 'Failed to download certificate');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="certificate-card">
      <p className="eyebrow">Certificate</p>
      <h4>{courseTitle}</h4>
      <p><strong>Learner:</strong> {cert.userName || 'Learner'}</p>
      <p><strong>Issued:</strong> {issuedLabel}</p>
      <div className="certificate-verify-row">
        <span className="state-badge completed">{verificationState}</span>
        <span className="meta-text">Verified by {verifiedBy}</span>
      </div>
      <div className="certificate-signature">
        <p className="certificate-signature-label">Authorized Signature</p>
        {signatureImageUrl ? (
          <img src={signatureImageUrl} alt={`${verifiedBy} signature`} className="certificate-signature-image" />
        ) : (
          <p className="certificate-signature-value">{signature}</p>
        )}
      </div>
      <small>Certificate ID: {cert.certificateId || cert._id}</small>
      <div className="certificate-actions">
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={handleDownload}
          disabled={downloading}
        >
          {downloading ? 'Preparing PDF...' : 'Download Certificate'}
        </button>
      </div>
      {downloadError && <p className="field-error certificate-download-note">{downloadError}</p>}
    </article>
  );
}
