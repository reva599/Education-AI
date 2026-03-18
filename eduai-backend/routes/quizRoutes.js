const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const quizController = require('../controllers/quizController');
const { protectAdmin, protectAny } = require('../middleware/authMiddleware');
const requireAdminRole = require('../middleware/adminMiddleware');
const validate = require('../middleware/validate');

router.get('/', quizController.getQuizzes);
router.get('/:id', protectAny, quizController.getQuiz);

// Nested validation for questions array
router.post(
	'/',
	protectAdmin,
	requireAdminRole,
	[
		body('title').optional().isString().withMessage('Title must be text'),
		body('course').notEmpty().withMessage('Course is required').isMongoId().withMessage('Course must be valid'),
		body('topicTitle').notEmpty().withMessage('Topic title is required'),
		body('difficultyLevel').optional().isIn(['Easy', 'Medium', 'Hard']).withMessage('Invalid quiz difficulty'),
		body('questions').isArray({ min: 1 }).withMessage('At least one question is required'),
		body('questions.*.question').notEmpty().withMessage('Question text is required'),
		body('questions.*.options').isArray({ min: 2 }).withMessage('Each question must have at least two options'),
		body('questions.*.answer').notEmpty().withMessage('Answer is required'),
		body('questions.*.difficulty').optional().isIn(['Easy', 'Medium', 'Hard']).withMessage('Invalid difficulty')
	],
	validate,
	quizController.createQuiz
);

module.exports = router;
