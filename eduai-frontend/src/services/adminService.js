import api from './api';

export const getAdmins = async (token) => {
  const res = await api.get('/admin', { headers: { Authorization: `Bearer ${token}` } });
  return res.data;
};

export const getUsers = async (token, params = {}) => {
  const res = await api.get('/admin/users', {
    params,
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
};

export const getInsights = async (token) => {
  const res = await api.get('/admin/insights', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
};

export default { getAdmins, getUsers, getInsights };
