const coinService = require('../services').coinService;
const asyncHandler = require('../utils/asyncHandler');

exports.getBalance = asyncHandler(async (req, res) => {
  const data = await coinService.getBalance(req.user.id);
  res.status(200).json({ success: true, ...data });
});

exports.getTransactions = asyncHandler(async (req, res) => {
  const data = await coinService.getTransactions(req.user.id, req.query);
  res.status(200).json({ success: true, ...data });
});

exports.addCoins = asyncHandler(async (req, res) => {
  const { amount, description } = req.body;
  const data = await coinService.addCoins(req.user.id, amount, description);
  res.status(200).json({ success: true, ...data });
});

exports.subtractCoins = asyncHandler(async (req, res) => {
  const { amount, description } = req.body;
  const data = await coinService.subtractCoins(req.user.id, amount, description);
  res.status(200).json({ success: true, ...data });
});
