import React from 'react';

export default function QuizCard({ quiz }) {
  return (
    <div className="quiz-card">
      <h4>{quiz.title}</h4>
      <p>Questions: {quiz.questions?.length || 0}</p>
    </div>
  );
}
