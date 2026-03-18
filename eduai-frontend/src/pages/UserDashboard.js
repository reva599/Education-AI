import React, { useContext, useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { completeCourse, fetchCourses, fetchMyLearning } from '../services/courseService';
import { formatDate } from '../utils/helpers';
import Avatar from '../components/Avatar';
import AITutor from '../components/AITutor';

function normalizeLearning(data) {
  const source = data && typeof data === 'object' ? data : {};
  return {
    counts: source.counts || { enrolled: 0, active: 0, completed: 0 },
    enrolledCourses: Array.isArray(source.enrolledCourses) ? source.enrolledCourses : [],
    activeEnrolledCourses: Array.isArray(source.activeEnrolledCourses) ? source.activeEnrolledCourses : [],
    completedCourses: Array.isArray(source.completedCourses) ? source.completedCourses : [],
  };
}

export default function UserDashboard() {
  const { token, user, logout, userType, updateStudentProfile } = useContext(AuthContext);
  const [courses, setCourses] = useState([]);
  const [learning, setLearning] = useState(() => normalizeLearning(null));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingCourseId, setActionLoadingCourseId] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const profileFileInputRef = useRef(null);
  const navigate = useNavigate();
  const effectiveToken = token || localStorage.getItem('eduai_token');
  const effectiveUserType = userType || localStorage.getItem('eduai_userType');

  const enrolledIds = useMemo(
    () => new Set((learning.enrolledCourses || []).map((course) => String(course._id))),
    [learning.enrolledCourses]
  );
  const completedIds = useMemo(
    () => new Set((learning.completedCourses || []).map((course) => String(course._id))),
    [learning.completedCourses]
  );

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [courseData, learningData] = await Promise.all([fetchCourses(), fetchMyLearning()]);
      setCourses(Array.isArray(courseData) ? courseData : []);
      setLearning(normalizeLearning(learningData));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        logout();
        navigate('/login');
        return;
      }
      console.error('Failed to load dashboard data', err);
      setError(err?.response?.data?.message || 'Failed to load dashboard data');
      setCourses([]);
      setLearning(normalizeLearning(null));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (effectiveUserType !== 'student' || !effectiveToken) {
      navigate('/login');
      return;
    }
    loadDashboardData();
  }, [effectiveUserType, effectiveToken, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCompleteCourse = async (courseId) => {
    setActionLoadingCourseId(courseId);
    setActionMessage('');
    setActionError('');

    try {
      const result = await completeCourse(courseId);
      setActionMessage(result?.message || 'Course marked as completed.');
      const refreshed = await fetchMyLearning();
      setLearning(normalizeLearning(refreshed));
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to mark course as completed');
    } finally {
      setActionLoadingCourseId('');
    }
  };

  const handleProfileFileChange = async (event) => {
    const file = event.target.files?.[0];
    // Reset file input so selecting the same file again still triggers onChange.
    event.target.value = '';
    if (!file) return;

    if (!file.type?.startsWith('image/')) {
      setProfileError('Please select a valid image file.');
      setProfileMessage('');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setProfileError('Image is too large. Please upload an image up to 2MB.');
      setProfileMessage('');
      return;
    }

    setProfileSaving(true);
    setProfileMessage('');
    setProfileError('');

    try {
      const fileData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      const result = await updateStudentProfile({ profileImageUrl: String(fileData || '') });
      setProfileMessage(result?.message || 'Profile image updated successfully');
    } catch (err) {
      setProfileError(err?.message || 'Failed to update profile image');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleOpenProfileImagePicker = () => {
    if (profileSaving) return;
    profileFileInputRef.current?.click();
  };

  return (
    <div className="page panel-stack">
      <section className="surface-card panel dashboard-header">
        <div className="dashboard-user-head">
          <Avatar
            src={user?.profileImageUrl}
            name={user?.name || 'Student'}
            size={68}
            className="dashboard-avatar"
          />
          <div>
            <p className="eyebrow">Student Workspace</p>
            <h1>Welcome, {user?.name || 'Student'}</h1>
            <p className="meta-text">{user?.email}</p>
            <div className="learning-counts">
              <span className="count-chip">Enrolled: {learning.counts.enrolled || 0}</span>
              <span className="count-chip">Active: {learning.counts.active || 0}</span>
              <span className="count-chip">Completed: {learning.counts.completed || 0}</span>
            </div>
            <div className="profile-inline-form">
              <input
                id="profile-image-upload"
                ref={profileFileInputRef}
                type="file"
                accept="image/*"
                className="profile-file-input"
                disabled={profileSaving}
                onChange={handleProfileFileChange}
              />
              <button
                type="button"
                className="btn btn-primary btn-small profile-upload-label"
                onClick={handleOpenProfileImagePicker}
                disabled={profileSaving}
              >
                {profileSaving ? 'Uploading...' : 'Upload Image'}
              </button>
              <span className="profile-inline-hint">JPG, PNG, WEBP up to 2MB</span>
            </div>
            {profileMessage && <p className="profile-inline-status ok">{profileMessage}</p>}
            {profileError && <p className="profile-inline-status err">{profileError}</p>}
          </div>
        </div>
        <button onClick={handleLogout} className="btn btn-danger" type="button">
          Logout
        </button>
      </section>

      {actionMessage && (
        <section className="surface-card panel">
          <div className="status-message">{actionMessage}</div>
        </section>
      )}
      {actionError && (
        <section className="surface-card panel">
          <div className="status-message error">{actionError}</div>
        </section>
      )}

      <section className="surface-card panel">
        <h2 className="section-title">My Enrolled Courses</h2>
        <p className="section-subtitle">Continue your active enrolled courses and mark completion when done.</p>

        {loading && <p>Loading your enrolled courses...</p>}
        {!loading && error && <div className="status-message error">{error}</div>}
        {!loading && !error && learning.activeEnrolledCourses.length === 0 && (
          <p>No active enrolled courses yet. Enroll from course pages to see them here.</p>
        )}

        {!loading && !error && learning.activeEnrolledCourses.length > 0 && (
          <div className="entity-grid">
            {learning.activeEnrolledCourses.map((course) => (
              <article key={course._id} className="entity-card">
                <h3>{course.title}</h3>
                <p>{course.description || 'Continue this course from the detail page.'}</p>
                <p className="meta-text">Topics: {course.topicsCount || (Array.isArray(course.content) ? course.content.length : 0)}</p>
                <div className="entity-actions">
                  <button
                    onClick={() => navigate(`/courses/${course._id}`)}
                    className="btn btn-primary btn-small"
                    type="button"
                  >
                    Continue Course
                  </button>
                  <button
                    onClick={() => handleCompleteCourse(course._id)}
                    className="btn btn-secondary btn-small"
                    type="button"
                    disabled={actionLoadingCourseId === course._id}
                  >
                    {actionLoadingCourseId === course._id ? 'Marking...' : 'Mark Completed'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Completed Courses</h2>
        <p className="section-subtitle">Courses you completed are listed here for quick review.</p>

        {loading && <p>Loading completed courses...</p>}
        {!loading && error && <div className="status-message error">{error}</div>}
        {!loading && !error && learning.completedCourses.length === 0 && <p>No completed courses yet.</p>}

        {!loading && !error && learning.completedCourses.length > 0 && (
          <div className="entity-grid">
            {learning.completedCourses.map((course) => (
              <article key={course._id} className="entity-card">
                <h3>{course.title}</h3>
                <p>{course.description || 'Completed course record.'}</p>
                <p className="meta-text">Completed: {course.completedAt ? formatDate(course.completedAt) : 'N/A'}</p>
                <button
                  onClick={() => navigate(`/courses/${course._id}`)}
                  className="btn btn-ghost btn-small"
                  type="button"
                >
                  Reopen Course
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Available Courses</h2>
        <p className="section-subtitle">Open any course page to enroll and unlock full topic content.</p>

        {loading && <p>Loading courses...</p>}
        {!loading && error && <div className="status-message error">{error}</div>}
        {!loading && !error && courses.length === 0 && <p>No courses available yet. Check back soon.</p>}

        {!loading && !error && courses.length > 0 && (
          <div className="entity-grid">
            {courses.map((course) => {
              const id = String(course._id);
              const isCompleted = completedIds.has(id);
              const isEnrolled = enrolledIds.has(id);

              return (
                <article key={course._id} className="entity-card">
                  <h3>{course.title}</h3>
                  <p className="meta-text">
                    Topics: {course.topicsCount || (Array.isArray(course.content) ? course.content.length : 0)}
                  </p>
                  <div className="course-state-row">
                    {isCompleted && <span className="state-badge completed">Completed</span>}
                    {!isCompleted && isEnrolled && <span className="state-badge enrolled">Enrolled</span>}
                    {!isCompleted && !isEnrolled && <span className="state-badge available">Not Enrolled</span>}
                  </div>
                  <button
                    onClick={() => navigate(`/courses/${course._id}`)}
                    className="btn btn-primary btn-small"
                    type="button"
                  >
                    View Course
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Progress Snapshot</h2>
        <p>Your certificates and quiz outcomes can be tracked from your dashboard workflow.</p>
        <Link to="/certificates" className="btn btn-ghost btn-small">View Certificates</Link>
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Need help while studying?</h2>
        <p className="section-subtitle">
          Ask focused course questions and get structured tutor guidance.
        </p>
        <AITutor />
      </section>
    </div>
  );
}
