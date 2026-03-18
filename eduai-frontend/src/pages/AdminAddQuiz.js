import React, { useState, useContext, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import quizService from '../services/quizService';
import { fetchCourses } from '../services/courseService';
import { normalizeErrors } from '../utils/validation';

const emptyQuestion = (difficulty = 'Easy') => ({
  question: '',
  options: ['', ''],
  answer: '',
  difficulty,
});

function normalizeTopic(topic, index) {
  if (typeof topic === 'string') {
    return {
      title: topic,
      difficulty: 'Easy',
      order: index + 1,
    };
  }

  if (!topic || typeof topic !== 'object') {
    return {
      title: `Topic ${index + 1}`,
      difficulty: 'Easy',
      order: index + 1,
    };
  }

  return {
    title: topic.title || `Topic ${index + 1}`,
    difficulty: topic.difficulty || 'Easy',
    order: topic.order || index + 1,
  };
}

export default function AdminAddQuiz() {
  const { token, userType } = useContext(AuthContext);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [difficultyLevel, setDifficultyLevel] = useState('Easy');
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [questions, setQuestions] = useState([emptyQuestion('Easy')]);
  const [errors, setErrors] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (userType !== 'admin') navigate('/admin/login');
  }, [navigate, userType]);

  useEffect(() => {
    let mounted = true;

    async function loadCourses() {
      try {
        setLoadingCourses(true);
        const data = await fetchCourses();
        if (mounted) setCourses(Array.isArray(data) ? data : []);
      } catch (err) {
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

  const selectedCourse = useMemo(
    () => courses.find((course) => course._id === courseId),
    [courses, courseId]
  );

  const availableTopics = useMemo(() => {
    const raw = Array.isArray(selectedCourse?.content) ? selectedCourse.content : [];
    return raw.map((topic, index) => normalizeTopic(topic, index));
  }, [selectedCourse]);

  useEffect(() => {
    if (!selectedCourse) {
      setTopicTitle('');
      setDifficultyLevel('Easy');
      setQuestions([emptyQuestion('Easy')]);
      return;
    }

    if (availableTopics.length > 0) {
      const firstTopic = availableTopics[0];
      setTopicTitle(firstTopic.title);
      setDifficultyLevel(firstTopic.difficulty || 'Easy');
      setQuestions((prev) => prev.map((q) => ({ ...q, difficulty: firstTopic.difficulty || 'Easy' })));
    } else {
      setTopicTitle('');
      setDifficultyLevel('Easy');
    }
  }, [selectedCourse, availableTopics]);

  const updateQuestion = (idx, field, value) => {
    const copy = [...questions];
    if (field.startsWith('option_')) {
      const optionIndex = Number(field.split('_')[1]);
      copy[idx].options[optionIndex] = value;
    } else {
      copy[idx][field] = value;
    }
    setQuestions(copy);
  };

  const addQuestion = () => setQuestions([...questions, emptyQuestion(difficultyLevel)]);

  const addOption = (questionIndex) => {
    const copy = [...questions];
    copy[questionIndex].options.push('');
    setQuestions(copy);
  };

  const handleTopicChange = (value) => {
    setTopicTitle(value);
    const selectedTopic = availableTopics.find((topic) => topic.title === value);
    const difficulty = selectedTopic?.difficulty || 'Easy';
    setDifficultyLevel(difficulty);
    setQuestions((prev) => prev.map((question) => ({ ...question, difficulty })));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setStatusMessage('');

    const normalizedQuestions = questions.map((question) => ({
      ...question,
      difficulty: difficultyLevel,
    }));

    try {
      await quizService.createQuiz(
        {
          title,
          course: courseId,
          topicTitle,
          difficultyLevel,
          questions: normalizedQuestions,
        },
        token
      );
      setTitle('');
      setQuestions([emptyQuestion(difficultyLevel)]);
      setStatusMessage('Topic quiz created successfully.');
    } catch (err) {
      setErrors(normalizeErrors(err));
    }
  };

  const fieldError = (path) => {
    const found = errors.find((error) => error.field === path);
    return found ? found.msg : null;
  };

  const genericError = errors.find((error) => !error.field);

  return (
    <div className="page admin-add-quiz">
      <section className="surface-card">
        <p className="eyebrow">Admin Action</p>
        <h1>Add Topic Quiz</h1>
        <p className="form-note">Create easy, medium, and hard quizzes mapped to course topics.</p>

        <form onSubmit={submit}>
          <div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Quiz title (optional, auto-generated if blank)"
            />
          </div>

          <div>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
              <option value="">Select course</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.title}
                </option>
              ))}
            </select>
            {loadingCourses && <p className="meta-text">Loading courses...</p>}
            {fieldError('course') && <div className="field-error">{fieldError('course')}</div>}
          </div>

          <div>
            <select
              value={topicTitle}
              onChange={(e) => handleTopicChange(e.target.value)}
              required
              disabled={!courseId || availableTopics.length === 0}
            >
              <option value="">Select topic</option>
              {availableTopics.map((topic) => (
                <option key={topic.title} value={topic.title}>
                  {topic.title} ({topic.difficulty})
                </option>
              ))}
            </select>
            {fieldError('topicTitle') && <div className="field-error">{fieldError('topicTitle')}</div>}
          </div>

          <div className="status-message">
            Quiz difficulty will follow selected topic level: <strong>{difficultyLevel}</strong>
          </div>

          {questions.map((question, questionIndex) => (
            <div key={questionIndex} className="question-block">
              <div className="question-head">
                <h3>Question {questionIndex + 1}</h3>
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() => addOption(questionIndex)}
                >
                  Add Option
                </button>
              </div>

              <div>
                <input
                  value={question.question}
                  onChange={(e) => updateQuestion(questionIndex, 'question', e.target.value)}
                  placeholder={`Question ${questionIndex + 1}`}
                />
                {fieldError(`questions.${questionIndex}.question`) && (
                  <div className="field-error">{fieldError(`questions.${questionIndex}.question`)}</div>
                )}
              </div>

              <div>
                {question.options.map((option, optionIndex) => (
                  <input
                    key={optionIndex}
                    value={option}
                    onChange={(e) => updateQuestion(questionIndex, `option_${optionIndex}`, e.target.value)}
                    placeholder={`Option ${optionIndex + 1}`}
                  />
                ))}
                {fieldError(`questions.${questionIndex}.options`) && (
                  <div className="field-error">{fieldError(`questions.${questionIndex}.options`)}</div>
                )}
              </div>

              <input
                value={question.answer}
                onChange={(e) => updateQuestion(questionIndex, 'answer', e.target.value)}
                placeholder="Correct answer"
              />

              <p className="meta-text">Difficulty: {difficultyLevel}</p>
            </div>
          ))}

          {genericError && <div className="field-error">{genericError.msg}</div>}
          {statusMessage && <div className="status-message">{statusMessage}</div>}

          <div className="admin-actions">
            <button type="button" className="btn btn-secondary" onClick={addQuestion}>Add Question</button>
            <button type="submit" className="btn btn-primary">Create Quiz</button>
          </div>
        </form>
      </section>
    </div>
  );
}
