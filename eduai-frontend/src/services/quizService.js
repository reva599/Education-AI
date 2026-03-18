import api from './api';

export const fetchQuizzes = async (params = {}) => {
  const res = await api.get('/quizzes', { params });
  return res.data;
};

export const fetchQuiz = async (id) => {
  const res = await api.get(`/quizzes/${id}`);
  return res.data;
};

export const createQuiz = async (quiz, token) => {
  const res = await api.post('/quizzes', quiz, { headers: { Authorization: `Bearer ${token}` } });
  return res.data;
};

export default { fetchQuizzes, fetchQuiz, createQuiz };
