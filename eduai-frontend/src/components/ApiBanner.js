import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function ApiBanner() {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('Service unavailable');
  const [retrying, setRetrying] = useState(false);
  const attemptRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const check = async () => {
      try {
        await api.get('/health');
        if (mountedRef.current) {
          attemptRef.current = 0;
          setVisible(false);
          setRetrying(false);
        }
      } catch (err) {
        if (mountedRef.current) {
          const errorMessage = err?.response?.data?.message || 'Service currently unavailable';
          setMessage(errorMessage);
          setVisible(true);
        }
      }
    };

    check();
    const intervalId = setInterval(check, 30000);

    const handler = (event) => {
      setMessage(event?.detail?.message || 'Network or API error');
      setVisible(true);
    };

    window.addEventListener('eduai-api-error', handler);

    return () => {
      mountedRef.current = false;
      clearInterval(intervalId);
      window.removeEventListener('eduai-api-error', handler);
    };
  }, []);

  const doRetry = async (manual = false) => {
    if (retrying) return;

    setRetrying(true);
    if (manual) attemptRef.current = 0;

    while (mountedRef.current) {
      const attempt = ++attemptRef.current;
      try {
        await api.get('/health');
        if (!mountedRef.current) return;

        setVisible(false);
        setRetrying(false);
        attemptRef.current = 0;
        return;
      } catch (err) {
        const backoff = Math.min(30, Math.pow(2, attempt)) * 1000;
        setMessage(err?.response?.data?.message || `Retrying... (attempt ${attempt})`);

        if (manual && attempt >= 1) {
          setRetrying(false);
          return;
        }

        await wait(backoff);
      }
    }

    setRetrying(false);
  };

  if (!visible) return null;

  return (
    <div className="api-banner">
      <div className="api-banner-content">
        <div className="api-banner-row">
          <p className="api-banner-message"><strong>Connection issue:</strong> {message} - some features may be limited.</p>
          <div className="api-banner-buttons">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => doRetry(true)} disabled={retrying}>
              Retry now
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => doRetry(false)} disabled={retrying}>
              {retrying ? 'Retrying...' : 'Auto-retry'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
