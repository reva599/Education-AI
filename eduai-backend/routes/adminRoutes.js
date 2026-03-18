const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protectAdmin } = require('../middleware/authMiddleware');
const requireAdminRole = require('../middleware/adminMiddleware');

router.get('/', protectAdmin, requireAdminRole, adminController.getAdmins);
router.get('/users', protectAdmin, requireAdminRole, adminController.getUsers);
router.get('/insights', protectAdmin, requireAdminRole, adminController.getInsights);

module.exports = router;
