import api from './api';

export const askTutor = async (payload) => {
  const res = await api.post('/tutor/ask', payload);
  return res.data;
};

export default { askTutor };
