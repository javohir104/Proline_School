const express = require('express');
const { protect } = require('../middleware/auth');
const premiumController = require('../controllers/premiumController');

const router = express.Router();

router.use(protect);
router.get('/', premiumController.info);
router.post('/buy', premiumController.buy);
router.put('/frame', premiumController.setFrame);
router.get('/stats', premiumController.stats);

module.exports = router;
