import React, { useEffect, useState } from 'react';
import { fetchCertificates } from '../services/certificateService';
import CertificateCard from '../components/CertificateCard';

export default function CertificatePage() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadCertificates() {
      try {
        setLoading(true);
        setError('');
        const items = await fetchCertificates();
        if (mounted) setCerts(Array.isArray(items) ? items : []);
      } catch (err) {
        console.error(err);
        if (mounted) {
          setError(err?.response?.data?.message || 'Failed to load certificates');
          setCerts([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadCertificates();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="page panel-stack certificate-page">
      <section className="surface-card panel">
        <p className="eyebrow">Certificates</p>
        <h1>Your Certificates</h1>
        <p>Review verified completions and keep a clear record of your performance.</p>
      </section>

      <section className="surface-card panel">
        {loading && <p>Loading certificates...</p>}
        {!loading && error && <div className="status-message error">{error}</div>}
        {!loading && !error && certs.length === 0 && <p>No certificates yet.</p>}
        {!loading && !error && certs.length > 0 && (
          <div className="cert-grid">
            {certs.map((cert) => (
              <CertificateCard key={cert._id} cert={cert} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
