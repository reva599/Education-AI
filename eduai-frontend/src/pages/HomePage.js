import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { fetchCourses } from '../services/courseService';

const featureCards = [
  {
    title: 'Adaptive Courses',
    description: 'Structured lessons generated for practical upskilling with clear learning outcomes.'
  },
  {
    title: 'Smart Quizzes',
    description: 'Assessment blocks aligned to course modules so progress is measurable and reliable.'
  },
  {
    title: 'Verified Certificates',
    description: 'Completion records that can be validated and shared as part of your portfolio.'
  },
  {
    title: 'Admin Automation',
    description: 'A focused admin workspace to manage members, content, and performance insights.'
  }
];

export default function HomePage() {
  const { userType } = useContext(AuthContext);
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      try {
        setLoadingCourses(true);
        setCoursesError('');
        const data = await fetchCourses();
        if (mounted) setCourses(Array.isArray(data) ? data.slice(0, 6) : []);
      } catch (err) {
        if (mounted) {
          setCourses([]);
          setCoursesError(err?.response?.data?.message || 'Failed to load courses');
        }
      } finally {
        if (mounted) setLoadingCourses(false);
      }
    }

    loadCourses();
    return () => {
      mounted = false;
    };
  }, []);

  const totalCourses = courses.length;
  const activeRoleLabel = userType ? `${userType.toUpperCase()} MODE` : 'GUEST MODE';

  return (
    <div className="page home-page">
      <section className="surface-card home-hero home-hero-3d">
        <div className="home-hero-content">
          <p className="eyebrow">AI Learning Platform</p>
          <h1 className="home-hero-title">Upskill faster with guided AI courses and verified outcomes.</h1>
          <p>
            EduAI combines course delivery, adaptive quizzes, and certificate workflows in one organized
            learning system for students and admins.
          </p>
          <p>
            Use the platform to learn at your own pace, track progression clearly, and keep your content
            operations structured.
          </p>
          <div className="home-actions">
            {!userType && (
              <>
                <Link to="/register" className="btn btn-primary">Create Free Account</Link>
                <Link to="/login" className="btn btn-ghost">Student Login</Link>
              </>
            )}
            {userType === 'student' && <Link to="/dashboard" className="btn btn-primary">Open Dashboard</Link>}
            {userType === 'admin' && <Link to="/admin" className="btn btn-primary">Open Admin Panel</Link>}
          </div>

          <div className="home-hero-chips">
            <span className="home-chip">Live Courses: {loadingCourses ? '...' : totalCourses}</span>
            <span className="home-chip">{activeRoleLabel}</span>
            <span className="home-chip">Certificates Enabled</span>
          </div>
        </div>

        <div className="hero-visual-3d" aria-hidden="true">
          <div className="hero-layer hero-layer-back" />
          <div className="hero-layer hero-layer-mid" />
          <div className="hero-layer hero-layer-front" />
          <div className="hero-orb hero-orb-a" />
          <div className="hero-orb hero-orb-b" />
          <div className="hero-orb hero-orb-c" />
          <div className="hero-grid-glow" />
        </div>
      </section>

      <section className="home-grid">
        {featureCards.map((item) => (
          <article key={item.title} className="surface-card feature-card">
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>
        ))}
      </section>

      <section className="surface-card home-cta">
        <h2 className="section-title">Available Courses</h2>
        <p className="section-subtitle">
          These are the current courses available in EduAI.
        </p>
        {loadingCourses && <p>Loading available courses...</p>}
        {!loadingCourses && coursesError && <div className="status-message error">{coursesError}</div>}
        {!loadingCourses && !coursesError && courses.length === 0 && <p>No courses available right now.</p>}
        {!loadingCourses && !coursesError && courses.length > 0 && (
          <div className="course-list">
            {courses.map((course) => (
              <article key={course._id} className="entity-card">
                <h3>{course.title}</h3>
                <p>{course.description || 'Course description will be updated soon.'}</p>
                <Link to={`/courses/${course._id}`} className="btn btn-primary btn-small">View Course</Link>
              </article>
            ))}
          </div>
        )}
        <div className="home-actions">
          <Link to="/courses" className="btn btn-ghost btn-small">View All Courses</Link>
        </div>
      </section>

      <section className="surface-card home-cta">
        <h2 className="section-title">AI Tutor Assistant</h2>
        <p className="section-subtitle">
          Personalized study guidance is available after student login.
        </p>
        <p>
          The AI Tutor helps with topic explanations, course-context questions, revision prompts,
          and practice quiz preparation.
        </p>
        <p>
          Login as a student to access full tutor chat with course mode, level selection, and follow-up prompts.
        </p>
        <div className="home-actions">
          {!userType && <Link to="/login" className="btn btn-primary btn-small">Student Login to Use AI Tutor</Link>}
          {userType === 'student' && <Link to="/dashboard" className="btn btn-primary btn-small">Open AI Tutor in Dashboard</Link>}
        </div>
      </section>
    </div>
  );
}
