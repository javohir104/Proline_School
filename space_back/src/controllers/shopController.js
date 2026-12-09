const shopService = require('../services/shopService');
const asyncHandler = require('../utils/asyncHandler');
const verifyPassword = require('../utils/verifyPassword');

exports.getAllProducts = asyncHandler(async (req, res) => {
  const data = await shopService.getAll();
  res.status(200).json({ success: true, ...data });
});

exports.purchaseProduct = asyncHandler(async (req, res) => {
  await verifyPassword(req.user.id, req.body?.password);
  const data = await shopService.purchase(req.user.id, req.params.productId);
  res.status(200).json({
    success: true,
    message: "So'rovingiz adminga yuborildi. Tasdiqlangach mahsulot beriladi.",
    ...data,
  });
});

exports.getPurchases = asyncHandler(async (req, res) => {
  const data = await shopService.getPurchases(req.user.id, req.query);
  res.status(200).json({ success: true, ...data });
});
