import api from './api';

export const fetchCourses = async () => {
  const res = await api.get('/courses');
  return res.data;
};

export const fetchCourse = async (id) => {
  const res = await api.get(`/courses/${id}`);
  return res.data;
};

export const fetchCourseContent = async (id) => {
  const res = await api.get(`/courses/${id}/content`);
  return res.data;
};

export const fetchEnrollmentStatus = async (id) => {
  const res = await api.get(`/courses/${id}/enrollment-status`);
  return res.data;
};

export const enrollInCourse = async (id) => {
  const res = await api.post(`/courses/${id}/enroll`);
  return res.data;
};

export const completeCourse = async (id) => {
  const res = await api.post(`/courses/${id}/complete`);
  return res.data;
};

export const fetchMyLearning = async () => {
  const res = await api.get('/courses/my/learning');
  return res.data;
};

export const createCourse = async (course, token) => {
  const res = await api.post('/courses', course, { headers: { Authorization: `Bearer ${token}` } });
  return res.data;
};

export default {
  fetchCourses,
  fetchCourse,
  fetchCourseContent,
  fetchEnrollmentStatus,
  enrollInCourse,
  completeCourse,
  fetchMyLearning,
  createCourse,
};
