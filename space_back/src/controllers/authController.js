const User = require('../models/User');
const jwt = require('jsonwebtoken');

const authService = require('../services').authService;

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  const userData = user.toPublicJSON ? user.toPublicJSON() : user.toObject();
  res.status(statusCode).json({
    success: true,
    token,
    user: userData,
  });
};

// Ro'yxatdan o'tish = ariza. Parol yo'q: admin tasdiqlaganda login/parol avtomatik yaratiladi.
exports.register = async (req, res, next) => {
  try {
    const { name, phone, direction } = req.body;
    const application = await authService.apply({ name, phone, direction });
    res.status(201).json({ success: true, application: { _id: application._id, name: application.name, phone: application.phone } });
  } catch (err) {
    next(err);
  }
};

// login: 8 xonali raqam (o'quvchi/ustoz) yoki email (admin)
exports.login = async (req, res, next) => {
  try {
    const { login, email, password } = req.body;
    const user = await authService.login({ login: login || email, password });
    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password -refreshToken');
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return next(new (require('../utils/AppError'))('Current password incorrect', 401));
    user.password = newPassword;
    user.plainPassword = null; // o'zi o'rnatgan parolni admin ko'rmaydi
    await user.save();
    res.status(200).json({ success: true, message: 'Password updated' });
  } catch (err) {
    next(err);
  }
};
