import axios from 'axios';

const API = "https://education-ai-ixkc.onrender.com";
const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const DEFAULT_API_BASE = `http://${host}:5001/api`;
const DEPLOY_API_BASE = `${API}/api`;
const HOST_DEFAULT_API_BASE = host === 'localhost' || host === '127.0.0.1'
  ? DEFAULT_API_BASE
  : DEPLOY_API_BASE;
const API_BASE = process.env.REACT_APP_API_URL || process.env.REACT_APP_API || HOST_DEFAULT_API_BASE;

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

// Attach token from localStorage (if present)
const token = localStorage.getItem('eduai_token');
if (token) {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export function setAuthToken(newToken) {
  if (newToken) {
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    localStorage.setItem('eduai_token', newToken);
  } else {
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem('eduai_token');
  }
}

export default api;

// Response interceptor: show errors consistently
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const timeoutError = err?.code === 'ECONNABORTED';
    const message = timeoutError
      ? 'Request timed out. Please try again.'
      : (err?.response?.data?.message || err.message || 'Network error');
    const isNetworkError = !status;
    const shouldNotifyBanner = isNetworkError || status >= 500;

    // Dispatch only actionable connectivity/server errors to the global banner.
    if (shouldNotifyBanner && typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('eduai-api-error', { detail: { message, status } }));
      } catch (e) {
        // fallback to console
        console.warn('Could not dispatch api error event', e);
      }
    }
    return Promise.reject(err);
  }
);
