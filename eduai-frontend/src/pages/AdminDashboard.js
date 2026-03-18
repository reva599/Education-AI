import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getInsights, getUsers } from '../services/adminService';
import { formatDate } from '../utils/helpers';
import Avatar from '../components/Avatar';

function normalizeInsights(data) {
  const source = data && typeof data === 'object' ? data : {};
  const overview = source.overview && typeof source.overview === 'object' ? source.overview : {};
  return {
    overview: {
      totalMembers: Number(overview.totalMembers) || 0,
      activeMembersLast30Days: Number(overview.activeMembersLast30Days) || 0,
      totalCourses: Number(overview.totalCourses) || 0,
      totalQuizzes: Number(overview.totalQuizzes) || 0,
      totalCertificates: Number(overview.totalCertificates) || 0,
      totalEnrollments: Number(overview.totalEnrollments) || 0,
      totalCompletions: Number(overview.totalCompletions) || 0,
      avgCompletionRate: Number(overview.avgCompletionRate) || 0,
    },
    coursePerformance: Array.isArray(source.coursePerformance) ? source.coursePerformance : [],
    memberGrowth: Array.isArray(source.memberGrowth) ? source.memberGrowth : [],
    certificatesByMonth: Array.isArray(source.certificatesByMonth) ? source.certificatesByMonth : [],
    recentCertificates: Array.isArray(source.recentCertificates) ? source.recentCertificates : [],
  };
}

export default function AdminDashboard() {
  const { token, userType } = useContext(AuthContext);
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [membersTotal, setMembersTotal] = useState(0);
  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  const [insights, setInsights] = useState(() => normalizeInsights(null));
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState('');

  useEffect(() => {
    if (userType !== 'admin') navigate('/admin/login');
  }, [navigate, userType]);

  useEffect(() => {
    let mounted = true;
    let timeoutId = null;

    async function loadMembers() {
      if (userType !== 'admin' || !token) {
        if (mounted) {
          setMembers([]);
          setMembersLoading(false);
        }
        return;
      }

      try {
        setMembersLoading(true);
        setMembersError('');
        const response = await getUsers(token, {
          page: 1,
          limit: 100,
          q: search.trim(),
          sortBy,
          sortDir,
        });
        if (!mounted) return;
        setMembers(Array.isArray(response?.users) ? response.users : []);
        setMembersTotal(Number(response?.total) || 0);
      } catch (err) {
        if (!mounted) return;
        setMembersError(err?.response?.data?.message || 'Failed to load member records');
      } finally {
        if (mounted) setMembersLoading(false);
      }
    }

    timeoutId = setTimeout(loadMembers, 220);
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
    };
  }, [token, userType, search, sortBy, sortDir]);

  useEffect(() => {
    let mounted = true;

    async function loadInsights() {
      if (userType !== 'admin' || !token) {
        if (mounted) {
          setInsights(normalizeInsights(null));
          setInsightsLoading(false);
        }
        return;
      }

      try {
        setInsightsLoading(true);
        setInsightsError('');
        const response = await getInsights(token);
        if (!mounted) return;
        setInsights(normalizeInsights(response));
      } catch (err) {
        if (!mounted) return;
        setInsightsError(err?.response?.data?.message || 'Failed to load platform insights');
      } finally {
        if (mounted) setInsightsLoading(false);
      }
    }

    loadInsights();
    return () => {
      mounted = false;
    };
  }, [token, userType]);

  const memberRows = useMemo(() => {
    return members.map((member) => {
      const enrolled = Number(member.enrolledCount) || 0;
      const completed = Number(member.completedCount) || 0;
      const completionRate = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;
      return { ...member, completionRate };
    });
  }, [members]);

  const metricCards = [
    {
      label: 'Total Members',
      value: insights.overview.totalMembers,
      meta: `${insights.overview.activeMembersLast30Days} active in last 30 days`,
    },
    {
      label: 'Published Courses',
      value: insights.overview.totalCourses,
      meta: `${insights.overview.totalQuizzes} quizzes available`,
    },
    {
      label: 'Certificates Issued',
      value: insights.overview.totalCertificates,
      meta: `${insights.overview.totalCompletions} completions recorded`,
    },
    {
      label: 'Completion Rate',
      value: `${insights.overview.avgCompletionRate}%`,
      meta: `${insights.overview.totalEnrollments} total enrollments`,
    },
  ];

  return (
    <div className="page admin-dashboard">
      <section className="surface-card panel">
        <p className="eyebrow">Admin Automation</p>
        <h1>Automation Console</h1>
        <p>
          Manage members, content operations, and performance insights from a focused admin workspace.
        </p>
        <div className="admin-actions">
          <Link to="/admin/courses/new" className="btn btn-primary btn-small">Add Course</Link>
          <Link to="/admin/quizzes/new" className="btn btn-secondary btn-small">Add Quiz</Link>
          <Link to="/courses" className="btn btn-ghost btn-small">View Courses</Link>
          <Link to="/certificates" className="btn btn-ghost btn-small">Review Certificates</Link>
        </div>
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Workspace Overview</h2>
        {insightsLoading && <p>Loading platform insights...</p>}
        {!insightsLoading && insightsError && <div className="status-message error">{insightsError}</div>}
        {!insightsLoading && !insightsError && (
          <div className="admin-metrics">
            {metricCards.map((card) => (
              <article key={card.label} className="admin-metric-card">
                <p className="admin-metric-label">{card.label}</p>
                <p className="admin-metric-value">{card.value}</p>
                <p className="admin-metric-meta">{card.meta}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <div className="admin-section-head">
          <div>
            <h2 className="section-title">Member Management</h2>
            {!membersLoading && !membersError && (
              <p className="meta-text">Showing {memberRows.length} of {membersTotal} members.</p>
            )}
          </div>
          <div className="admin-controls">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search member by name/email"
              className="admin-control-input"
            />
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="admin-control-input">
              <option value="createdAt">Sort: Created</option>
              <option value="name">Sort: Name</option>
              <option value="email">Sort: Email</option>
            </select>
            <select value={sortDir} onChange={(event) => setSortDir(event.target.value)} className="admin-control-input">
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>

        {membersLoading && <p>Loading members...</p>}
        {!membersLoading && membersError && <div className="status-message error">{membersError}</div>}
        {!membersLoading && !membersError && memberRows.length === 0 && <p>No member records found.</p>}
        {!membersLoading && !membersError && memberRows.length > 0 && (
          <div className="table-wrap">
            <table className="progress-table">
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Enrolled</th>
                  <th>Completed</th>
                  <th>Completion Rate</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {memberRows.map((member) => (
                  <tr key={member._id}>
                    <td>
                      <Avatar src={member.profileImageUrl} name={member.name || 'Student'} size={34} />
                    </td>
                    <td>{member.name}</td>
                    <td>{member.email}</td>
                    <td>{member.enrolledCount || 0}</td>
                    <td>{member.completedCount || 0}</td>
                    <td>{member.completionRate}%</td>
                    <td>{formatDate(member.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Content and Performance Insights</h2>
        {insightsLoading && <p>Loading performance metrics...</p>}
        {!insightsLoading && insightsError && <div className="status-message error">{insightsError}</div>}
        {!insightsLoading && !insightsError && (
          <div className="admin-insights-grid">
            <article className="admin-insight-card">
              <h3>Top Course Performance</h3>
              {insights.coursePerformance.length === 0 ? (
                <p>No course performance data yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="progress-table">
                    <thead>
                      <tr>
                        <th>Course</th>
                        <th>Enrollments</th>
                        <th>Completions</th>
                        <th>Completion Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {insights.coursePerformance.map((course) => (
                        <tr key={course.courseId}>
                          <td>{course.title}</td>
                          <td>{course.enrollments}</td>
                          <td>{course.completions}</td>
                          <td>{course.completionRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="admin-insight-card">
              <h3>Member Growth (Last 6 Months)</h3>
              {insights.memberGrowth.length === 0 ? (
                <p>No growth data available.</p>
              ) : (
                <div className="admin-trend-list">
                  {insights.memberGrowth.map((item) => (
                    <div key={`members-${item.label}`} className="admin-trend-row">
                      <span>{item.label}</span>
                      <span>{item.value}</span>
                    </div>
                  ))}
                </div>
              )}

              <h3>Certificate Issuance Trend</h3>
              {insights.certificatesByMonth.length === 0 ? (
                <p>No certificate data available.</p>
              ) : (
                <div className="admin-trend-list">
                  {insights.certificatesByMonth.map((item) => (
                    <div key={`certs-${item.label}`} className="admin-trend-row">
                      <span>{item.label}</span>
                      <span>{item.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        )}
      </section>

      <section className="surface-card panel">
        <h2 className="section-title">Recent Certificate Activity</h2>
        {insightsLoading && <p>Loading certificate activity...</p>}
        {!insightsLoading && insightsError && <div className="status-message error">{insightsError}</div>}
        {!insightsLoading && !insightsError && insights.recentCertificates.length === 0 && (
          <p>No certificate activity yet.</p>
        )}
        {!insightsLoading && !insightsError && insights.recentCertificates.length > 0 && (
          <div className="table-wrap">
            <table className="progress-table">
              <thead>
                <tr>
                  <th>Certificate ID</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Issued</th>
                </tr>
              </thead>
              <tbody>
                {insights.recentCertificates.map((cert) => (
                  <tr key={cert._id}>
                    <td>{cert.certificateId}</td>
                    <td>{cert.userName}</td>
                    <td>{cert.courseTitle}</td>
                    <td>{cert.verificationStatus}</td>
                    <td>{formatDate(cert.issuedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

