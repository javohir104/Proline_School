const asyncHandler = require('../utils/asyncHandler');
const Lesson = require('../models/Lesson');

exports.getAllLessons = asyncHandler(async (req, res) => {
  const lessons = await Lesson.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, lessons });
});

exports.createLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.create(req.body);
  res.status(201).json({ success: true, lesson });
});

exports.getLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });
  res.status(200).json({ success: true, lesson });
});

exports.updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });
  res.status(200).json({ success: true, lesson });
});

exports.deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findByIdAndDelete(req.params.id);
  if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });
  res.status(200).json({ success: true, message: 'Lesson deleted' });
});
