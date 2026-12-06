const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const authController = require('../controllers/authController');
const { DIRECTIONS } = require('../config/directions');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Ismni kiriting'),
    body('phone').trim().notEmpty().withMessage('Telefon raqamni kiriting'),
    body('direction').optional().isIn(DIRECTIONS).withMessage('Fanni tanlang'),
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  [
    body('login').trim().notEmpty().withMessage('Loginni kiriting'),
    body('password').notEmpty().withMessage('Parolni kiriting'),
  ],
  validate,
  authController.login
);

router.get('/me', protect, authController.me);
// Parolni almashtirish yo'q: login va parol bir marta beriladi va admin doim ko'ra oladi

module.exports = router;
