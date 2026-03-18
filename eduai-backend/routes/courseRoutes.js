const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const courseController = require('../controllers/courseController');
const { protectAdmin, protectAny, protectUser } = require('../middleware/authMiddleware');
const requireAdminRole = require('../middleware/adminMiddleware');
const validate = require('../middleware/validate');

router.get('/', courseController.getCourses);
router.get('/my/learning', protectUser, courseController.getMyLearning);
router.post('/:id/enroll', protectUser, courseController.enrollInCourse);
router.post('/:id/complete', protectUser, courseController.completeCourse);
router.get('/:id/enrollment-status', protectUser, courseController.getEnrollmentStatus);
router.get('/:id/content', protectAny, courseController.getCourseContent);
router.get('/:id', courseController.getCourse);
router.post(
	'/',
	protectAdmin,
	requireAdminRole,
	[
		body('title').notEmpty().withMessage('Title is required'),
		body('description').optional().isString().withMessage('Description must be text'),
		body('introduction').optional().isObject().withMessage('Introduction must be an object'),
		body('introduction.technologyName').optional().isString().withMessage('Technology name must be text'),
		body('introduction.founderName').optional().isString().withMessage('Founder name must be text'),
		body('introduction.inventedYear').optional().isInt({ min: 1000, max: 2100 }).withMessage('Invented year must be valid'),
		body('introduction.founderIntro').optional().isString().withMessage('Founder intro must be text'),
		body('introduction.overview').optional().isString().withMessage('Overview must be text'),
		body('introduction.bookUrl').optional().isString().withMessage('Book URL must be text'),
		body('introduction.founderPageUrl').optional().isString().withMessage('Founder page URL must be text'),
		body('content').optional().isArray().withMessage('Content must be an array'),
		body('content.*').optional().custom((topic) => {
			if (typeof topic === 'string') return true;
			if (topic && typeof topic === 'object') return true;
			throw new Error('Each content entry must be text or topic object');
		}),
		body('content.*.title').optional().isString().withMessage('Topic title must be text'),
		body('content.*.textContent').optional().isString().withMessage('Topic text must be text'),
		body('content.*.keyTakeaways').optional().isArray().withMessage('Topic key takeaways must be an array'),
		body('content.*.keyTakeaways.*').optional().isString().withMessage('Each key takeaway must be text'),
		body('content.*.codeExample').optional().isObject().withMessage('Code example must be an object'),
		body('content.*.codeExample.language').optional().isString().withMessage('Code language must be text'),
		body('content.*.codeExample.snippet').optional().isString().withMessage('Code snippet must be text'),
		body('content.*.codeExample.explanation').optional().isString().withMessage('Code explanation must be text'),
		body('content.*.realWorldExample').optional().isObject().withMessage('Real world example must be an object'),
		body('content.*.realWorldExample.title').optional().isString().withMessage('Real world title must be text'),
		body('content.*.realWorldExample.people').optional().isString().withMessage('People field must be text'),
		body('content.*.realWorldExample.story').optional().isString().withMessage('Real world story must be text'),
		body('content.*.realWorldExample.impact').optional().isString().withMessage('Real world impact must be text'),
		body('content.*.realWorldScenarios').optional().isArray().withMessage('Real world scenarios must be an array'),
		body('content.*.realWorldScenarios.*.title').optional().isString().withMessage('Scenario title must be text'),
		body('content.*.realWorldScenarios.*.people').optional().isString().withMessage('Scenario people must be text'),
		body('content.*.realWorldScenarios.*.timeContext').optional().isString().withMessage('Scenario time context must be text'),
		body('content.*.realWorldScenarios.*.story').optional().isString().withMessage('Scenario story must be text'),
		body('content.*.realWorldScenarios.*.impact').optional().isString().withMessage('Scenario impact must be text'),
		body('content.*.difficulty').optional().isIn(['Easy', 'Medium', 'Hard']).withMessage('Invalid topic difficulty')
	],
	validate,
	courseController.createCourse
);

module.exports = router;
