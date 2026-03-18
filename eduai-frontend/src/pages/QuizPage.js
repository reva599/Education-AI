import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchQuiz } from '../services/quizService';

export default function QuizPage() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0, percent: 0 });

  useEffect(() => {
    let mounted = true;

    async function loadQuiz() {
      if (!id) {
        if (mounted) {
          setQuiz(null);
          setError('Quiz ID is required');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');
      setSubmitted(false);
      setAnswers({});
      try {
        const data = await fetchQuiz(id);
        if (mounted) setQuiz(data || null);
      } catch (err) {
        console.error(err);
        if (mounted) {
          setQuiz(null);
          setError(err?.response?.data?.message || 'Failed to load quiz');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadQuiz();
    return () => {
      mounted = false;
    };
  }, [id]);

  const questions = useMemo(
    () => (Array.isArray(quiz?.questions) ? quiz.questions : []),
    [quiz]
  );

  const handleAnswerChange = (questionIndex, optionValue) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: optionValue }));
  };

  const handleSubmitQuiz = (event) => {
    event.preventDefault();

    const total = questions.length;
    let correct = 0;

    questions.forEach((question, index) => {
      if ((answers[index] || '').trim() === String(question.answer || '').trim()) {
        correct += 1;
      }
    });

    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
    setScore({ correct, total, percent });
    setSubmitted(true);
  };

  if (loading) {
    return (
      <div className="page panel-stack quiz-page">
        <section className="surface-card panel">
          <h1>Quiz</h1>
          <p>Loading...</p>
        </section>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="page panel-stack quiz-page">
        <section className="surface-card panel">
          <h1>Quiz</h1>
          <div className="status-message error">{error || 'No quiz found.'}</div>
          <p><Link to="/courses" className="text-link">Return to courses</Link></p>
        </section>
      </div>
    );
  }

  return (
    <div className="page panel-stack quiz-page">
      <section className="surface-card panel">
        <p className="eyebrow">Topic Quiz</p>
        <h1>{quiz.title}</h1>
        <p className="meta-text">Course: {quiz.course?.title || 'N/A'}</p>
        <p className="meta-text">Topic: {quiz.topicTitle || 'General'}</p>
        <p className="meta-text">Difficulty: {quiz.difficultyLevel || 'Easy'}</p>
        <p>Questions: {questions.length}</p>
      </section>

      <section className="surface-card panel">
        {questions.length === 0 ? (
          <p>No questions available for this quiz yet.</p>
        ) : (
          <form onSubmit={handleSubmitQuiz} className="quiz-form">
            {questions.map((question, questionIndex) => (
              <article key={questionIndex} className="quiz-question-card">
                <h3>{questionIndex + 1}. {question.question || `Question ${questionIndex + 1}`}</h3>
                <p className="meta-text">Level: {question.difficulty || quiz.difficultyLevel || 'Easy'}</p>

                <div className="quiz-options">
                  {(Array.isArray(question.options) ? question.options : []).map((option, optionIndex) => (
                    <label key={`${questionIndex}-${optionIndex}`} className="quiz-option-item">
                      <input
                        type="radio"
                        name={`q-${questionIndex}`}
                        value={option}
                        checked={answers[questionIndex] === option}
                        onChange={() => handleAnswerChange(questionIndex, option)}
                        disabled={submitted}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>

                {submitted && (
                  <p className={answers[questionIndex] === question.answer ? 'quiz-answer-correct' : 'quiz-answer-wrong'}>
                    Correct answer: {question.answer}
                  </p>
                )}
              </article>
            ))}

            {!submitted ? (
              <button type="submit" className="btn btn-primary">Submit Quiz</button>
            ) : (
              <div className="status-message">
                Score: {score.correct}/{score.total} ({score.percent}%)
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
