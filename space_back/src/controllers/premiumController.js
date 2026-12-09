const asyncHandler = require('../utils/asyncHandler');
const premiumService = require('../services/premiumService');
const verifyPassword = require('../utils/verifyPassword');

exports.info = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, premium: premiumService.info(req.user) });
});

exports.buy = asyncHandler(async (req, res) => {
  await verifyPassword(req.user._id, req.body?.password);
  const user = await premiumService.buy(req.user._id);
  res.status(200).json({ success: true, user: user.toPublicJSON(), premium: premiumService.info(user) });
});

exports.setFrame = asyncHandler(async (req, res) => {
  const user = await premiumService.setFrame(req.user._id, req.body.frame);
  res.status(200).json({ success: true, user: user.toPublicJSON() });
});

exports.stats = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, stats: await premiumService.stats(req.user._id) });
});
