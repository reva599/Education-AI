const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const certificateController = require('../controllers/certificateController');
const { protectAdmin, protectAny } = require('../middleware/authMiddleware');
const requireAdminRole = require('../middleware/adminMiddleware');
const validate = require('../middleware/validate');

router.get('/', protectAny, certificateController.getCertificates);
router.post(
	'/',
	protectAdmin,
	requireAdminRole,
	[
		body('userId').optional().isMongoId().withMessage('User id must be valid'),
		body('userName').optional().isString().withMessage('User name must be text'),
		body('userEmail').optional().isEmail().withMessage('User email must be valid'),
		body().custom((payload) => {
			if (!payload?.userId && !payload?.userName) {
				throw new Error('User name or user id is required');
			}
			return true;
		}),
		body('course').notEmpty().withMessage('Course id is required'),
		body('score').optional().isNumeric().withMessage('Score must be a number')
	],
	validate,
	certificateController.generateCertificate
);

module.exports = router;
