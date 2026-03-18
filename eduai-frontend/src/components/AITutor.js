import React, { useEffect, useMemo, useState } from 'react';
import { fetchCourses } from '../services/courseService';
import { askTutor } from '../services/tutorService';

const QUICK_QUESTIONS = [
  'Explain this topic in simple terms.',
  'Give me a study plan for this topic.',
  'Ask me 5 practice quiz questions with answers.',
];

function renderMessageLines(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function AITutor({ courseId = '' }) {
  const fixedCourse = Boolean(courseId);
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(courseId || '');
  const [level, setLevel] = useState('Beginner');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'I am your AI Tutor. Ask any study question and I will explain, give steps, and quiz guidance.',
      provider: 'eduai-fallback',
      followUps: QUICK_QUESTIONS,
      matchedTopics: [],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedCourseId(courseId || '');
  }, [courseId]);

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      try {
        setLoadingCourses(true);
        const list = await fetchCourses();
        if (mounted) setCourses(Array.isArray(list) ? list : []);
      } catch (_) {
        if (mounted) setCourses([]);
      } finally {
        if (mounted) setLoadingCourses(false);
      }
    }

    loadCourses();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedCourseLabel = useMemo(() => {
    if (!selectedCourseId) return 'General Tutor Mode';
    const match = courses.find((course) => String(course._id) === String(selectedCourseId));
    return match?.title || 'Course-specific Tutor Mode';
  }, [courses, selectedCourseId]);

  const sendQuestion = async (rawQuestion) => {
    const trimmed = String(rawQuestion || '').trim();
    if (!trimmed || loading) return;

    const userMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      text: trimmed,
    };

    const conversation = [...messages, userMessage];
    const history = conversation.slice(-10).map((message) => ({
      role: message.role,
      content: message.text,
    }));

    setMessages(conversation);
    setQuestion('');
    setError('');
    setLoading(true);

    try {
      const response = await askTutor({
        question: trimmed,
        courseId: selectedCourseId || undefined,
        level,
        history,
      });

      const assistantMessage = {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        text: response?.answer || 'I could not generate an answer. Please try again.',
        provider: response?.provider || 'eduai-fallback',
        followUps: Array.isArray(response?.followUps) ? response.followUps : [],
        matchedTopics: Array.isArray(response?.matchedTopics) ? response.matchedTopics : [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const message = err?.response?.data?.message || 'Tutor request failed. Please try again.';
      setError(message);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant-error`,
          role: 'assistant',
          text: `I hit a connection issue: ${message}`,
          provider: 'eduai-fallback',
          followUps: QUICK_QUESTIONS,
          matchedTopics: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await sendQuestion(question);
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        text: 'Chat reset complete. Ask your next question.',
        provider: 'eduai-fallback',
        followUps: QUICK_QUESTIONS,
        matchedTopics: [],
      },
    ]);
    setError('');
    setQuestion('');
  };

  return (
    <section className="ai-tutor">
      <div className="ai-tutor-head">
        <div>
          <h3>AI Tutor Assistant</h3>
          <p className="ai-tip">Ask focused topic questions to get structured explanations and study guidance.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-small" onClick={clearChat}>
          Clear Chat
        </button>
      </div>

      <div className="ai-controls">
        {!fixedCourse && (
          <label className="ai-control-group">
            <span>Course Context</span>
            <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} disabled={loadingCourses || loading}>
              <option value="">General (All Courses)</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="ai-control-group">
          <span>Learning Level</span>
          <select value={level} onChange={(e) => setLevel(e.target.value)} disabled={loading}>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>
      </div>

      <p className="ai-mode-text">
        Mode: <strong>{selectedCourseLabel}</strong> | Level: <strong>{level}</strong>
      </p>

      <div className="ai-chat-window">
        {messages.map((message) => (
          <article key={message.id} className={`ai-msg ai-msg-${message.role}`}>
            <p className="ai-msg-role">
              {message.role === 'user' ? 'You' : 'Tutor'}
              {message.role === 'assistant' && message.provider && (
                <span className="ai-provider-tag">{message.provider}</span>
              )}
            </p>
            <div className="ai-msg-body">
              {renderMessageLines(message.text).map((line, index) => (
                <p key={`${message.id}-line-${index}`}>{line}</p>
              ))}
            </div>
            {message.role === 'assistant' && Array.isArray(message.matchedTopics) && message.matchedTopics.length > 0 && (
              <p className="ai-meta-text">
                Matched topics: {message.matchedTopics.map((topic) => topic.title).join(', ')}
              </p>
            )}
            {message.role === 'assistant' && Array.isArray(message.followUps) && message.followUps.length > 0 && (
              <div className="ai-followups">
                {message.followUps.slice(0, 3).map((followUp, index) => (
                  <button
                    key={`${message.id}-followup-${index}`}
                    type="button"
                    className="ai-chip"
                    onClick={() => sendQuestion(followUp)}
                    disabled={loading}
                  >
                    {followUp}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
        {loading && <p className="ai-loading">Tutor is thinking...</p>}
      </div>

      <form className="ai-form" onSubmit={onSubmit}>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Type your study question..."
          rows={3}
          maxLength={2000}
          disabled={loading}
        />
        <div className="ai-form-actions">
          <small className="ai-char-count">{question.length}/2000</small>
          <button type="submit" className="btn btn-primary btn-small" disabled={loading || question.trim().length < 3}>
            {loading ? 'Asking...' : 'Ask Tutor'}
          </button>
        </div>
      </form>

      {error && <div className="status-message error">{error}</div>}
    </section>
  );
}
