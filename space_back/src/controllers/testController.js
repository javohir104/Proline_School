const testService = require('../services').testService;
const questionService = require('../services').questionService;
const asyncHandler = require('../utils/asyncHandler');

exports.createTest = asyncHandler(async (req, res) => {
  const test = await testService.create(req.body);
  res.status(201).json({ success: true, test });
});

exports.getAllTests = asyncHandler(async (req, res) => {
  const data = await testService.getAll(req.query);
  res.status(200).json({ success: true, ...data });
});

exports.getTest = asyncHandler(async (req, res) => {
  const test = await testService.getById(req.params.id);
  res.status(200).json({ success: true, test });
});

exports.updateTest = asyncHandler(async (req, res) => {
  const test = await testService.update(req.params.id, req.body);
  res.status(200).json({ success: true, test });
});

exports.deleteTest = asyncHandler(async (req, res) => {
  await testService.delete(req.params.id);
  res.status(200).json({ success: true, message: 'Test deleted' });
});

exports.createQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.create(req.params.testId, req.body);
  res.status(201).json({ success: true, question });
});

exports.getQuestions = asyncHandler(async (req, res) => {
  const questions = await questionService.getByTest(req.params.testId);
  res.status(200).json({ success: true, questions });
});

exports.updateQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.update(req.params.questionId, req.body);
  res.status(200).json({ success: true, question });
});

exports.deleteQuestion = asyncHandler(async (req, res) => {
  await questionService.delete(req.params.questionId);
  res.status(200).json({ success: true, message: 'Question deleted' });
});
