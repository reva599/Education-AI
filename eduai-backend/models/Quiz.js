const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    options: { type: [String], required: true },
    answer: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
  },
  { _id: false }
);

const QuizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    topicTitle: { type: String, trim: true, default: '' },
    difficultyLevel: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    title: { type: String, trim: true },
    questions: { type: [QuestionSchema], default: [] },
  },
  {
    collection: 'quizzes',
    timestamps: true,
  }
);

module.exports = mongoose.model('Quiz', QuizSchema);
