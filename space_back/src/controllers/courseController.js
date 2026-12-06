const courseService = require('../services').courseService;
const asyncHandler = require('../utils/asyncHandler');

exports.createCourse = asyncHandler(async (req, res) => {
  const course = await courseService.create(req.body, req.user.id);
  res.status(201).json({ success: true, course });
});

exports.getAllCourses = asyncHandler(async (req, res) => {
  const data = await courseService.getAll(req.query);
  res.status(200).json({ success: true, ...data });
});

exports.getCourse = asyncHandler(async (req, res) => {
  const course = await courseService.getById(req.params.id);
  res.status(200).json({ success: true, course });
});

exports.updateCourse = asyncHandler(async (req, res) => {
  const course = await courseService.update(req.params.id, req.body, req.user.id, req.user.role === 'admin');
  res.status(200).json({ success: true, course });
});

exports.deleteCourse = asyncHandler(async (req, res) => {
  await courseService.delete(req.params.id, req.user.id, req.user.role === 'admin');
  res.status(200).json({ success: true, message: 'Course deleted' });
});
