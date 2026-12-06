const battleService = require('../services/battleService');
const asyncHandler = require('../utils/asyncHandler');

exports.findMatch = asyncHandler(async (req, res) => {
  const direction = req.body.direction || req.user.direction;
  const battle = await battleService.findMatch(req.user.id, direction);
  res.status(200).json({ success: true, battleId: battle._id, status: battle.status });
});

exports.startBot = asyncHandler(async (req, res) => {
  const direction = req.body.direction || req.user.direction;
  const battle = await battleService.startBot(req.user.id, direction);
  res.status(200).json({ success: true, battleId: battle._id, status: battle.status });
});

exports.getBattle = asyncHandler(async (req, res) => {
  const battle = await battleService.getForUser(req.params.id, req.user.id, req.user.role === 'admin');
  res.status(200).json({ success: true, battle });
});

exports.answer = asyncHandler(async (req, res) => {
  const { index, option } = req.body;
  const result = await battleService.answer(req.params.id, req.user.id, { index, option });
  res.status(200).json({ success: true, ...result });
});

exports.cancel = asyncHandler(async (req, res) => {
  await battleService.cancel(req.params.id, req.user.id);
  res.status(200).json({ success: true, message: 'Battle bekor qilindi' });
});

exports.history = asyncHandler(async (req, res) => {
  const data = await battleService.history(req.user.id, req.query);
  res.status(200).json({ success: true, ...data });
});

exports.stats = asyncHandler(async (req, res) => {
  const stats = await battleService.stats(req.user.id);
  res.status(200).json({ success: true, stats });
});

// ---- Admin ----
exports.listQuestions = asyncHandler(async (req, res) => {
  const data = await battleService.listQuestions(req.query);
  res.status(200).json({ success: true, ...data });
});

exports.createQuestion = asyncHandler(async (req, res) => {
  const question = await battleService.createQuestion(req.body);
  res.status(201).json({ success: true, question });
});

exports.updateQuestion = asyncHandler(async (req, res) => {
  const question = await battleService.updateQuestion(req.params.id, req.body);
  res.status(200).json({ success: true, question });
});

exports.deleteQuestion = asyncHandler(async (req, res) => {
  await battleService.deleteQuestion(req.params.id);
  res.status(200).json({ success: true, message: "Savol o'chirildi" });
});

exports.listBattles = asyncHandler(async (req, res) => {
  const data = await battleService.listBattles(req.query);
  res.status(200).json({ success: true, ...data });
});
