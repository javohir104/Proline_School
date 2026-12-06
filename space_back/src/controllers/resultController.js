const resultService = require('../services').resultService;
const asyncHandler = require('../utils/asyncHandler');

exports.submitResult = asyncHandler(async (req, res) => {
  const { answers, timeSpent } = req.body;
  const result = await resultService.submit(req.user.id, req.params.testId, answers, timeSpent);
  res.status(201).json({ success: true, result });
});

exports.getHistory = asyncHandler(async (req, res) => {
  const data = await resultService.getHistory(req.user.id, req.query);
  res.status(200).json({ success: true, ...data });
});

exports.getResult = asyncHandler(async (req, res) => {
  const result = await resultService.getById(req.params.id, req.user.id, req.user.role === 'admin');
  res.status(200).json({ success: true, result });
});

exports.getAllResults = asyncHandler(async (req, res) => {
  const data = await resultService.getAll(req.query);
  res.status(200).json({ success: true, ...data });
});
