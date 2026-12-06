const express = require('express');
const { protect } = require('../middleware/auth');
const resultController = require('../controllers/resultController');

const router = express.Router();

router.post('/:testId/submit', protect, resultController.submitResult);
router.get('/history', protect, resultController.getHistory);
router.get('/:id', protect, resultController.getResult);
router.get('/', protect, resultController.getAllResults);

module.exports = router;
