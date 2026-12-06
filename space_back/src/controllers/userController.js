const userService = require('../services').userService;
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  res.status(200).json({ success: true, user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  res.status(200).json({ success: true, user });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const data = await userService.getAll(req.query);
  res.status(200).json({ success: true, ...data });
});

exports.blockUser = asyncHandler(async (req, res) => {
  const { block } = req.body;
  const user = await userService.blockUser(req.params.id, block);
  res.status(200).json({ success: true, user });
});

exports.changeRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const user = await userService.changeRole(req.params.id, role);
  res.status(200).json({ success: true, user });
});
