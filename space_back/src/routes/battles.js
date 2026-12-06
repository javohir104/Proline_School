const express = require('express');
const { protect } = require('../middleware/auth');
const battleController = require('../controllers/battleController');

const router = express.Router();

router.use(protect);

router.post('/find', battleController.findMatch);
router.post('/bot', battleController.startBot);
router.get('/history', battleController.history);
router.get('/stats', battleController.stats);
router.get('/:id', battleController.getBattle);
router.post('/:id/answer', battleController.answer);
router.post('/:id/cancel', battleController.cancel);

module.exports = router;
