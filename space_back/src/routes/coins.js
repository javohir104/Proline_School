const express = require('express');
const { protect, admin } = require('../middleware/auth');
const coinController = require('../controllers/coinController');

const router = express.Router();

router.get('/balance', protect, coinController.getBalance);
router.get('/transactions', protect, coinController.getTransactions);
// Coin qo'shish/ayirish: ustoz paneli (/api/teacher) yoki admin paneli (/api/admin/students/:id/coins)

module.exports = router;
