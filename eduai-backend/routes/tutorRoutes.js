const express = require('express');
const { body } = require('express-validator');
const tutorController = require('../controllers/tutorController');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/ask',
  [
    body('question')
      .isString()
      .withMessage('Question must be text')
      .trim()
      .isLength({ min: 3, max: 2000 })
      .withMessage('Question must be between 3 and 2000 characters'),
    body('courseId')
      .optional({ checkFalsy: true })
      .isMongoId()
      .withMessage('Course ID must be valid'),
    body('level')
      .optional({ checkFalsy: true })
      .isIn(['Beginner', 'Intermediate', 'Advanced'])
      .withMessage('Invalid level'),
    body('history')
      .optional()
      .isArray({ max: 20 })
      .withMessage('History must be an array with at most 20 messages'),
    body('history.*.role')
      .optional()
      .isIn(['user', 'assistant'])
      .withMessage('History role must be user or assistant'),
    body('history.*.content')
      .optional()
      .isString()
      .withMessage('History content must be text')
      .isLength({ max: 1500 })
      .withMessage('History message is too long'),
  ],
  validate,
  tutorController.askTutor
);

module.exports = router;
