const User = require('../models/User');
const AppError = require('./AppError');

// Muhim amallar (xarid, premium) oldidan profil parolini tekshirish.
// 401 emas, 403 qaytaramiz — frontend 401 da sessiyani yopib yuboradi.
const verifyPassword = async (userId, password) => {
  if (!password || typeof password !== 'string') {
    throw new AppError('Parolni kiriting', 400);
  }
  const user = await User.findById(userId).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Parol noto‘g‘ri', 403);
  }
};

module.exports = verifyPassword;
