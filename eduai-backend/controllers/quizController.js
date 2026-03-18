const Quiz = require('../models/Quiz');
const Course = require('../models/Course');
const User = require('../models/User');

const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard'];

function normalizeDifficulty(value) {
  if (typeof value !== 'string') return 'Easy';
  const trimmed = value.trim();
  return DIFFICULTY_LEVELS.includes(trimmed) ? trimmed : 'Easy';
}

function normalizeTopicTitle(value) {
  return String(value || '').trim();
}

function normalizeQuestion(question = {}, fallbackDifficulty = 'Easy') {
  return {
    question: String(question.question || '').trim(),
    options: Array.isArray(question.options) ? question.options.map((option) => String(option).trim()).filter(Boolean) : [],
    answer: String(question.answer || '').trim(),
    difficulty: normalizeDifficulty(question.difficulty || fallbackDifficulty),
  };
}

function normalizeQuizPayload(payload = {}) {
  const difficultyLevel = normalizeDifficulty(payload.difficultyLevel);
  const questions = Array.isArray(payload.questions)
    ? payload.questions.map((question) => normalizeQuestion(question, difficultyLevel))
    : [];

  return {
    title: String(payload.title || '').trim(),
    topicTitle: normalizeTopicTitle(payload.topicTitle),
    course: payload.course,
    difficultyLevel,
    questions,
  };
}

exports.createQuiz = async (req, res) => {
  try {
    const payload = normalizeQuizPayload(req.body);
    const course = await Course.findById(payload.course).select('title content');
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const rawTopics = Array.isArray(course.content) ? course.content : [];
    const matchingTopic = rawTopics.find((topic) => {
      if (!topic) return false;
      if (typeof topic === 'string') return topic.trim() === payload.topicTitle;
      return String(topic.title || '').trim() === payload.topicTitle;
    });

    const topicDifficulty = typeof matchingTopic === 'object' ? normalizeDifficulty(matchingTopic.difficulty) : payload.difficultyLevel;
    const resolvedDifficulty = normalizeDifficulty(topicDifficulty || payload.difficultyLevel);
    const questions = payload.questions.map((question) => ({ ...question, difficulty: resolvedDifficulty }));
    const title = payload.title || `${course.title} - ${payload.topicTitle} Quiz`;

    const quiz = await Quiz.create({
      course: payload.course,
      title,
      topicTitle: payload.topicTitle,
      difficultyLevel: resolvedDifficulty,
      questions,
    });

    res.status(201).json(quiz);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getQuizzes = async (req, res) => {
  try {
    const filter = {};
    if (req.query.courseId) filter.course = req.query.courseId;
    if (req.query.topicTitle) filter.topicTitle = req.query.topicTitle;
    if (req.query.difficultyLevel) filter.difficultyLevel = normalizeDifficulty(req.query.difficultyLevel);

    const quizzes = await Quiz.find(filter).populate('course').sort({ createdAt: -1 });
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate('course');
    if (!quiz) return res.status(404).json({ message: 'Not found' });

    const auth = req.auth || {};
    if (auth.role === 'admin' && auth.id) {
      return res.json(quiz);
    }

    if (auth.userType !== 'student' || !auth.userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const courseId = quiz?.course?._id || quiz?.course;
    const user = await User.findById(auth.userId).select('_id enrolledCourses');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const isEnrolled = Array.isArray(user.enrolledCourses)
      ? user.enrolledCourses.some((enrolledId) => String(enrolledId) === String(courseId))
      : false;

    if (!isEnrolled) {
      return res.status(403).json({ message: 'Enroll in this course to access the quiz' });
    }

    res.json(quiz);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
