import React, { createContext, useState, useEffect } from 'react';
import * as authService from '../services/authService';
import { setAuthToken } from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('eduai_token'));
  const [admin, setAdmin] = useState(() => JSON.parse(localStorage.getItem('eduai_admin')) || null);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('eduai_user')) || null);
  const [userType, setUserType] = useState(() => localStorage.getItem('eduai_userType') || null);

  useEffect(() => {
    if (token) {
      localStorage.setItem('eduai_token', token);
      setAuthToken(token);
    } else {
      localStorage.removeItem('eduai_token');
      setAuthToken(null);
    }
  }, [token]);

  // Keep auth state consistent: no token means no active logged-in user/admin session.
  useEffect(() => {
    if (!token) {
      setAdmin(null);
      setUser(null);
      setUserType(null);
      localStorage.removeItem('eduai_userType');
    }
  }, [token]);

  useEffect(() => {
    if (admin) {
      localStorage.setItem('eduai_admin', JSON.stringify(admin));
      localStorage.setItem('eduai_userType', 'admin');
    } else {
      localStorage.removeItem('eduai_admin');
      if (!user) localStorage.removeItem('eduai_userType');
    }
  }, [admin, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('eduai_user', JSON.stringify(user));
      localStorage.setItem('eduai_userType', 'student');
    } else {
      localStorage.removeItem('eduai_user');
      if (!admin) localStorage.removeItem('eduai_userType');
    }
  }, [user, admin]);

  const login = async (credentials) => {
    try {
      const res = await authService.login(credentials);
      // Persist immediately to avoid route-guard race right after login navigation.
      setAuthToken(res.token);
      localStorage.setItem('eduai_userType', 'admin');
      if (res.admin) localStorage.setItem('eduai_admin', JSON.stringify(res.admin));
      localStorage.removeItem('eduai_user');
      setToken(res.token);
      setUser(null);
      setAdmin(res.admin || null);
      setUserType('admin');
      return res;
    } catch (err) {
      const message = err?.response?.data?.message || err.message || 'Login failed';
      throw new Error(message);
    }
  };

  const userLogin = async (credentials) => {
    try {
      const res = await authService.userLogin(credentials);
      // Persist immediately to avoid route-guard race right after login navigation.
      setAuthToken(res.token);
      localStorage.setItem('eduai_userType', 'student');
      if (res.user) localStorage.setItem('eduai_user', JSON.stringify(res.user));
      localStorage.removeItem('eduai_admin');
      setToken(res.token);
      setAdmin(null);
      setUser(res.user || null);
      setUserType('student');
      return res;
    } catch (err) {
      const message = err?.response?.data?.message || err.message || 'Login failed';
      throw new Error(message);
    }
  };

  const register = async (data) => {
    try {
      const res = await authService.register(data);
      return res;
    } catch (err) {
      const message = err?.response?.data?.message || err.message || 'Registration failed';
      throw new Error(message);
    }
  };

  const updateStudentProfile = async (data) => {
    try {
      const res = await authService.updateUserProfile(data);
      setUser(res.user || null);
      return res;
    } catch (err) {
      const message = err?.response?.data?.message || err.message || 'Profile update failed';
      throw new Error(message);
    }
  };

  const logout = () => {
    setToken(null);
    setAdmin(null);
    setUser(null);
    setUserType(null);
  };

  return (
    <AuthContext.Provider value={{ token, admin, user, userType, login, userLogin, register, updateStudentProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
