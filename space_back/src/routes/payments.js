const express = require('express');
const { protect } = require('../middleware/auth');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

// To'lov tizimlari callback'lari (JWT'siz, o'z imzosi bilan tekshiriladi)
router.post('/payme', paymentController.payme);
router.post('/click/prepare', paymentController.clickPrepare);
router.post('/click/complete', paymentController.clickComplete);

// O'quvchi
router.get('/my', protect, paymentController.my);
router.get('/status', protect, paymentController.status);
router.post('/checkout', protect, paymentController.checkout);

module.exports = router;
