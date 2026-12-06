const express = require('express');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const pushService = require('../services/pushService');

const router = express.Router();

// PWA push uchun ochiq kalit
router.get('/key', (req, res) => res.status(200).json({ success: true, key: pushService.publicKey() }));

router.post(
  '/subscribe',
  protect,
  asyncHandler(async (req, res) => {
    const sub = await pushService.subscribe(req.user._id, req.body?.subscription);
    if (!sub) throw new AppError('Obuna ma’lumoti noto‘g‘ri', 400);
    res.status(200).json({ success: true });
  })
);

router.post(
  '/unsubscribe',
  protect,
  asyncHandler(async (req, res) => {
    await pushService.unsubscribe(req.user._id, req.body?.endpoint);
    res.status(200).json({ success: true });
  })
);

module.exports = router;
