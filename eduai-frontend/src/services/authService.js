import api from './api';

export const login = async (credentials) => {
  const res = await api.post('/auth/login', credentials);
  return res.data;
};

export const userLogin = async (credentials) => {
  const res = await api.post('/auth/user/login', credentials);
  return res.data;
};

export const register = async (data) => {
  const res = await api.post('/auth/user/register', data);
  return res.data;
};

export const updateUserProfile = async (data) => {
  const res = await api.patch('/auth/user/profile', data);
  return res.data;
};

export const verify = async () => {
  const res = await api.get('/auth/verify');
  return res.data;
};

export default { login, userLogin, register, updateUserProfile, verify };

