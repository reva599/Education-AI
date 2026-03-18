import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ApiBanner from './components/ApiBanner';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/HomePage';
import UserLogin from './pages/UserLogin';
import UserRegister from './pages/UserRegister';
import AdminLogin from './pages/AdminLogin';
import UserDashboard from './pages/UserDashboard';
import CoursePage from './pages/CoursePage';
import QuizPage from './pages/QuizPage';
import CertificatePage from './pages/CertificatePage';
import AdminDashboard from './pages/AdminDashboard';
import AdminAddCourse from './pages/AdminAddCourse';
import AdminAddQuiz from './pages/AdminAddQuiz';

export default function App() {
  return (
    <div className="app-root">
      <ApiBanner />
      <Navbar />
      <main className="app-main">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<UserLogin />} />
            <Route path="/register" element={<UserRegister />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/courses" element={<CoursePage />} />
            <Route path="/courses/:id" element={<CoursePage />} />
            <Route path="/quiz/:id" element={<QuizPage />} />
            <Route path="/certificates" element={<CertificatePage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/courses/new" element={<AdminAddCourse />} />
            <Route path="/admin/quizzes/new" element={<AdminAddQuiz />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
