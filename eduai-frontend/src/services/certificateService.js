import api from './api';

export const fetchCertificates = async () => {
  const res = await api.get('/certificates');
  return res.data;
};

export const generateCertificate = async (payload, token) => {
  const res = await api.post('/certificates', payload, { headers: { Authorization: `Bearer ${token}` } });
  return res.data;
};

export default { fetchCertificates, generateCertificate };
