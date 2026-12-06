const express = require('express');
const { protect } = require('../middleware/auth');
const shopController = require('../controllers/shopController');

const router = express.Router();

// Mahsulot qo'shish/tahrirlash faqat admin panel orqali: /api/admin/products
router.get('/', shopController.getAllProducts);
router.post('/purchase/:productId', protect, shopController.purchaseProduct);
router.get('/purchases', protect, shopController.getPurchases);

module.exports = router;
