const express = require('express');
const { body } = require('express-validator');
const { register, login, updateProfile } = require('../controllers/userAuthController');
const { protectUser } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
const DATA_IMAGE_PREFIX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i;

function isValidProfileImage(value) {
  const input = String(value || '').trim();
  if (!input) return true;

  if (DATA_IMAGE_PREFIX.test(input)) {
    // Keep image payload size bounded to avoid oversized profile records.
    return input.length <= 6 * 1024 * 1024;
  }

  try {
    const parsed = new URL(input);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// User registration
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().withMessage('Invalid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('profileImageUrl')
      .optional({ checkFalsy: true })
      .isURL({ require_protocol: true })
      .withMessage('Profile image URL must be a valid URL'),
  ],
  validate,
  register
);

// User login
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Invalid email'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validate,
  login
);

router.patch(
  '/profile',
  protectUser,
  [
    body('profileImageUrl')
      .optional()
      .custom((value) => isValidProfileImage(value))
      .withMessage('Profile image must be an image URL or uploaded image data'),
  ],
  validate,
  updateProfile
);

module.exports = router;
