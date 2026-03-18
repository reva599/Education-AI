import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  enrollInCourse,
  fetchCourse,
  fetchCourseContent,
  fetchCourses,
  fetchEnrollmentStatus,
} from '../services/courseService';
import { fetchQuizzes } from '../services/quizService';
import { AuthContext } from '../context/AuthContext';
import AITutor from '../components/AITutor';

function normalizeIntroduction(introduction, fallbackTitle = '') {
  const raw = introduction && typeof introduction === 'object' ? introduction : {};
  const normalizeUrl = (value) => {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) return '';
    if (/^https?:\/\//i.test(text)) return text;
    return `https://${text}`;
  };

  return {
    technologyName: raw.technologyName || fallbackTitle,
    founderName: raw.founderName || 'Not specified',
    inventedYear: raw.inventedYear || 'N/A',
    founderIntro: raw.founderIntro || '',
    overview: raw.overview || '',
    bookUrl: normalizeUrl(raw.bookUrl),
    founderPageUrl: normalizeUrl(raw.founderPageUrl),
  };
}

function normalizeOverviewTopic(topic, index) {
  if (typeof topic === 'string') {
    const text = topic.trim();
    return {
      title: `Topic ${index + 1}`,
      difficulty: 'Easy',
      order: index + 1,
      overview: text.length > 180 ? `${text.slice(0, 177)}...` : text,
    };
  }

  if (!topic || typeof topic !== 'object') {
    return {
      title: `Topic ${index + 1}`,
      difficulty: 'Easy',
      order: index + 1,
      overview: '',
    };
  }

  return {
    title: topic.title || `Topic ${index + 1}`,
    difficulty: topic.difficulty || 'Easy',
    order: topic.order || index + 1,
    overview: topic.overview || '',
  };
}

function normalizeTopic(topic, index) {
  if (typeof topic === 'string') {
    return {
      title: `Topic ${index + 1}`,
      textContent: topic,
      difficulty: 'Easy',
      order: index + 1,
      keyTakeaways: [],
      codeExample: { language: '', snippet: '', explanation: '' },
      realWorldExample: { title: '', people: '', story: '', impact: '' },
      realWorldScenarios: [],
    };
  }

  if (!topic || typeof topic !== 'object') {
    return {
      title: `Topic ${index + 1}`,
      textContent: '',
      difficulty: 'Easy',
      order: index + 1,
      keyTakeaways: [],
      codeExample: { language: '', snippet: '', explanation: '' },
      realWorldExample: { title: '', people: '', story: '', impact: '' },
      realWorldScenarios: [],
    };
  }

  const codeExample = topic.codeExample && typeof topic.codeExample === 'object' ? topic.codeExample : {};
  const realWorldExample = topic.realWorldExample && typeof topic.realWorldExample === 'object' ? topic.realWorldExample : {};

  const realWorldScenarios = Array.isArray(topic.realWorldScenarios)
    ? topic.realWorldScenarios.map((scenario, scenarioIndex) => {
      if (!scenario || typeof scenario !== 'object') {
        return {
          title: `Scenario ${scenarioIndex + 1}`,
          people: '',
          timeContext: '',
          story: '',
          impact: '',
        };
      }
      return {
        title: scenario.title || `Scenario ${scenarioIndex + 1}`,
        people: scenario.people || '',
        timeContext: scenario.timeContext || '',
        story: scenario.story || '',
        impact: scenario.impact || '',
      };
    })
    : [];

  return {
    title: topic.title || `Topic ${index + 1}`,
    textContent: topic.textContent || topic.text || '',
    difficulty: topic.difficulty || 'Easy',
    order: topic.order || index + 1,
    keyTakeaways: Array.isArray(topic.keyTakeaways) ? topic.keyTakeaways : [],
    codeExample: {
      language: codeExample.language || '',
      snippet: codeExample.snippet || '',
      explanation: codeExample.explanation || '',
    },
    realWorldExample: {
      title: realWorldExample.title || '',
      people: realWorldExample.people || '',
      story: realWorldExample.story || '',
      impact: realWorldExample.impact || '',
    },
    realWorldScenarios,
  };
}

async function loadUnlockedBundle(courseId) {
  const [courseData, quizData] = await Promise.all([
    fetchCourseContent(courseId),
    fetchQuizzes({ courseId }),
  ]);
  return {
    courseData: courseData || null,
    quizData: Array.isArray(quizData) ? quizData : [],
  };
}

export default function CoursePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, userType } = useContext(AuthContext);

  const [courses, setCourses] = useState([]);
  const [course, setCourse] = useState(null);
  const [unlockedCourse, setUnlockedCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState('');
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    async function load() {
      setLoading(true);
      setError('');
      setContentError('');
      setEnrollMessage('');

      try {
        if (id) {
          const overviewCourse = await fetchCourse(id);
          if (!mounted) return;

          setCourse(overviewCourse || null);
          setCourses([]);
          setUnlockedCourse(null);
          setQuizzes([]);
          setIsEnrolled(false);

          if (!token) return;

          if (userType === 'admin') {
            setIsEnrolled(true);
            setContentLoading(true);
            try {
              const { courseData, quizData } = await loadUnlockedBundle(id);
              if (!mounted) return;
              setUnlockedCourse(courseData);
              setQuizzes(quizData);
            } catch (err) {
              if (!mounted) return;
              setContentError(err?.response?.data?.message || 'Failed to load full course content');
            } finally {
              if (mounted) setContentLoading(false);
            }
            return;
          }

          if (userType !== 'student') return;

          try {
            const status = await fetchEnrollmentStatus(id);
            if (!mounted) return;

            const enrolled = Boolean(status?.isEnrolled);
            setIsEnrolled(enrolled);
            if (!enrolled) return;

            setContentLoading(true);
            const { courseData, quizData } = await loadUnlockedBundle(id);
            if (!mounted) return;
            setUnlockedCourse(courseData);
            setQuizzes(quizData);
          } catch (err) {
            if (!mounted) return;
            setContentError(err?.response?.data?.message || 'Failed to load enrollment details');
          } finally {
            if (mounted) setContentLoading(false);
          }
        } else {
          const list = await fetchCourses();
          if (mounted) {
            setCourses(Array.isArray(list) ? list : []);
            setCourse(null);
            setUnlockedCourse(null);
            setQuizzes([]);
          }
        }
      } catch (err) {
        console.error(err);
        if (mounted) {
          setError(err?.response?.data?.message || 'Failed to load course data');
          setCourse(null);
          setUnlockedCourse(null);
          setCourses([]);
          setQuizzes([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [id, token, userType]);

  const intro = useMemo(() => {
    const source = unlockedCourse || course;
    return normalizeIntroduction(source?.introduction, source?.title || '');
  }, [course, unlockedCourse]);

  const overviewTopics = useMemo(() => {
    const rawContent = Array.isArray(course?.content) ? course.content : [];
    return rawContent.map((topic, index) => normalizeOverviewTopic(topic, index));
  }, [course]);

  const fullTopics = useMemo(() => {
    const rawContent = Array.isArray(unlockedCourse?.content) ? unlockedCourse.content : [];
    return rawContent.map((topic, index) => normalizeTopic(topic, index));
  }, [unlockedCourse]);

  const findTopicQuiz = (topic) => {
    const byTitle = quizzes.find(
      (quiz) => String(quiz.topicTitle || '').trim().toLowerCase() === topic.title.trim().toLowerCase()
    );
    if (byTitle) return byTitle;
    return quizzes.find((quiz) => quiz.difficultyLevel === topic.difficulty);
  };

  const handleEnroll = async () => {
    if (!id) return;

    if (!token) {
      navigate('/login');
      return;
    }

    if (userType !== 'student') {
      setContentError('Only student accounts can enroll in courses.');
      return;
    }

    setEnrollLoading(true);
    setContentLoading(true);
    setContentError('');
    setEnrollMessage('');

    try {
      await enrollInCourse(id);
      const { courseData, quizData } = await loadUnlockedBundle(id);
      setIsEnrolled(true);
      setUnlockedCourse(courseData);
      setQuizzes(quizData);
      setEnrollMessage('Enrollment successful. Full course content is now unlocked.');
    } catch (err) {
      setContentError(err?.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrollLoading(false);
      setContentLoading(false);
    }
  };

  return (
    <div className="page panel-stack course-page">
      <section className="surface-card panel">
        <p className="eyebrow">Course Library</p>
        <h1>{id ? 'Course Details' : 'Courses'}</h1>
      </section>

      {loading && (
        <section className="surface-card panel">
          <p>Loading...</p>
        </section>
      )}

      {!loading && error && (
        <section className="surface-card panel">
          <div className="status-message error">{error}</div>
        </section>
      )}

      {!loading && !error && id && !course && (
        <section className="surface-card panel">
          <p>Course not found.</p>
          <Link to="/courses" className="text-link">Back to all courses</Link>
        </section>
      )}

      {!loading && !error && id && course && (
        <>
          <section className="surface-card course-detail">
            <h2>{course.title}</h2>
            <p>{course.description || 'No description available for this course.'}</p>
            <p className="meta-text">Total topics: {overviewTopics.length}</p>
            <Link to="/courses" className="btn btn-ghost btn-small">Back to all courses</Link>
          </section>

          <section className="surface-card panel">
            <h2 className="section-title">Technology Introduction</h2>
            <p className="section-subtitle">{intro.overview || 'Intro details not available.'}</p>
            <div className="intro-grid">
              <div className="intro-item"><strong>Technology:</strong> {intro.technologyName}</div>
              <div className="intro-item"><strong>Founder:</strong> {intro.founderName}</div>
              <div className="intro-item"><strong>Invented Year:</strong> {intro.inventedYear}</div>
            </div>
            {intro.founderIntro && <p>{intro.founderIntro}</p>}
            <div className="intro-links">
              {intro.bookUrl && (
                <a href={intro.bookUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-small">
                  Reference Book URL
                </a>
              )}
              {intro.founderPageUrl && (
                <a href={intro.founderPageUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-small">
                  Founder Page
                </a>
              )}
            </div>
          </section>

          <section className="surface-card panel">
            <h2 className="section-title">Course Syllabus</h2>
            {!isEnrolled ? (
              <>
                <p className="section-subtitle">
                  Syllabus is locked. Enroll in this course to access full topic list and detailed chapter content.
                </p>
                <p className="meta-text">Total topics in this course: {overviewTopics.length}</p>
              </>
            ) : (
              <>
                <p className="section-subtitle">
                  You are enrolled. Full syllabus and chapter details are now unlocked.
                </p>
                {overviewTopics.length === 0 && <p>No topics available yet for this course.</p>}
                <div className="topic-grid">
                  {overviewTopics.map((topic) => (
                    <article key={`${topic.title}-${topic.order}`} className="topic-card">
                      <div className="topic-card-head">
                        <h3>{topic.order}. {topic.title}</h3>
                        <span className={`difficulty-badge ${String(topic.difficulty || 'easy').toLowerCase()}`}>
                          {topic.difficulty || 'Easy'}
                        </span>
                      </div>
                      <p>{topic.overview || 'Overview will be added soon.'}</p>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          {!isEnrolled && (
            <section className="surface-card panel">
              <h2 className="section-title">Unlock Full Course Content</h2>
              {userType !== 'student' && (
                <p className="section-subtitle">
                  Sign in with a student account to enroll and access full topic content.
                </p>
              )}
              {userType === 'student' && (
                <p className="section-subtitle">
                  Enroll in this course to open full topic explanations, code examples, and topic quizzes.
                </p>
              )}
              {contentError && <div className="status-message error">{contentError}</div>}
              {enrollMessage && <div className="status-message">{enrollMessage}</div>}
              {userType === 'student' ? (
                <button type="button" className="btn btn-primary" onClick={handleEnroll} disabled={enrollLoading || contentLoading}>
                  {enrollLoading ? 'Enrolling...' : 'Enroll Course'}
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>
                  Go to Student Login
                </button>
              )}
            </section>
          )}

          {isEnrolled && (
            <section className="surface-card panel">
              <h2 className="section-title">Full Topic Content</h2>
              <p className="section-subtitle">
                Study each topic, review examples, then attend the related quiz.
              </p>

              {contentLoading && <p>Loading enrolled content...</p>}
              {!contentLoading && contentError && <div className="status-message error">{contentError}</div>}
              {!contentLoading && !contentError && fullTopics.length === 0 && (
                <p>No detailed content found for this course.</p>
              )}

              {!contentLoading && !contentError && fullTopics.length > 0 && (
                <div className="topic-grid">
                  {fullTopics.map((topic) => {
                    const topicQuiz = findTopicQuiz(topic);

                    return (
                      <article key={`${topic.title}-${topic.order}`} className="topic-card">
                        <div className="topic-card-head">
                          <h3>{topic.order}. {topic.title}</h3>
                          <span className={`difficulty-badge ${topic.difficulty.toLowerCase()}`}>{topic.difficulty}</span>
                        </div>

                        <p>{topic.textContent || 'No explanatory content added for this topic yet.'}</p>

                        {Array.isArray(topic.keyTakeaways) && topic.keyTakeaways.length > 0 && (
                          <div className="topic-block">
                            <h4>Key Takeaways</h4>
                            <ul className="takeaway-list">
                              {topic.keyTakeaways.map((item, idx) => (
                                <li key={`${topic.title}-takeaway-${idx}`}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {(topic.codeExample.snippet || topic.codeExample.explanation) && (
                          <div className="topic-block">
                            <h4>Code Example {topic.codeExample.language ? `(${topic.codeExample.language})` : ''}</h4>
                            {topic.codeExample.snippet && (
                              <pre className="code-block"><code>{topic.codeExample.snippet}</code></pre>
                            )}
                            {topic.codeExample.explanation && <p className="meta-text">{topic.codeExample.explanation}</p>}
                          </div>
                        )}

                        {(topic.realWorldExample.title || topic.realWorldExample.story || topic.realWorldExample.people) && (
                          <div className="topic-block">
                            <h4>Real World Human Example</h4>
                            {topic.realWorldExample.title && <p><strong>{topic.realWorldExample.title}</strong></p>}
                            {topic.realWorldExample.people && <p><strong>People:</strong> {topic.realWorldExample.people}</p>}
                            {topic.realWorldExample.story && <p>{topic.realWorldExample.story}</p>}
                            {topic.realWorldExample.impact && <p><strong>Impact:</strong> {topic.realWorldExample.impact}</p>}
                          </div>
                        )}

                        {Array.isArray(topic.realWorldScenarios) && topic.realWorldScenarios.length > 0 && (
                          <div className="topic-block">
                            <h4>More Real-World Scenarios (Time-Based)</h4>
                            <div className="scenario-list">
                              {topic.realWorldScenarios.map((scenario, scenarioIndex) => (
                                <article key={`${topic.title}-scenario-${scenarioIndex}`} className="scenario-card">
                                  <p><strong>{scenario.title}</strong></p>
                                  {scenario.timeContext && <p className="meta-text"><strong>Time:</strong> {scenario.timeContext}</p>}
                                  {scenario.people && <p className="meta-text"><strong>People:</strong> {scenario.people}</p>}
                                  {scenario.story && <p>{scenario.story}</p>}
                                  {scenario.impact && <p><strong>Impact:</strong> {scenario.impact}</p>}
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="topic-quiz-cta">
                          {topicQuiz ? (
                            <Link to={`/quiz/${topicQuiz._id}`} className="btn btn-primary btn-small">
                              Attend Topic Quiz
                            </Link>
                          ) : (
                            <p className="meta-text">Quiz not added yet for this topic.</p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <AITutor courseId={id} />
        </>
      )}

      {!loading && !error && !id && (
        <section className="surface-card panel">
          {courses.length === 0 ? (
            <p>No courses yet.</p>
          ) : (
            <div className="course-list">
              {courses.map((item) => {
                const itemIntro = normalizeIntroduction(item.introduction, item.title);
                return (
                  <article key={item._id} className="entity-card">
                    <h3>{item.title}</h3>
                    <p>{item.description || 'Open this course to view topic overview and enroll.'}</p>
                    <p className="meta-text">Founder: {itemIntro.founderName}</p>
                    <p className="meta-text">Topics: {Array.isArray(item.content) ? item.content.length : 0}</p>
                    <Link to={`/courses/${item._id}`} className="btn btn-primary btn-small">View Course</Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
