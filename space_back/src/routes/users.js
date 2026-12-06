const express = require('express');
const { protect, admin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/me', protect, userController.getProfile);
router.put('/me', protect, userController.updateProfile);
router.get('/', protect, admin, userController.getAllUsers);
router.put('/:id/block', protect, admin, userController.blockUser);
router.put('/:id/role', protect, admin, userController.changeRole);

module.exports = router;
