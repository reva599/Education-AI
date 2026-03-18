const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const authCtrl = require('../controllers/adminAuthController');
const { protectAny } = require('../middleware/authMiddleware');

router.post(
	'/login',
	[
		body('email').isEmail().withMessage('Valid email required'),
		body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
	],
	validate,
	authCtrl.login
);

router.get('/verify', protectAny, authCtrl.verify);

module.exports = router;
