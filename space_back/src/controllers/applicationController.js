const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createStudentAccount } = require('../services/studentAccountService');

exports.list = asyncHandler(async (req, res) => {
  const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  const [applications, pendingCount] = await Promise.all([
    Application.find({ status }).populate('user', 'name login +plainPassword').sort({ createdAt: -1 }).limit(200).lean(),
    Application.countDocuments({ status: 'pending' }),
  ]);
  res.status(200).json({ success: true, applications, pendingCount });
});

// Tasdiqlash: akkaunt avtomatik ochiladi, login/parol javobda qaytadi
exports.approve = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new AppError('Ariza topilmadi', 404);
  if (application.status !== 'pending') throw new AppError('Bu ariza allaqachon ko‘rib chiqilgan', 400);
  const { user, credentials } = await createStudentAccount({
    name: req.body.name || application.name,
    phone: application.phone,
    direction: req.body.direction || application.direction,
    groupId: req.body.groupId,
  });
  application.status = 'approved';
  application.user = user._id;
  application.handledBy = req.user._id;
  application.handledAt = new Date();
  await application.save();
  res.status(200).json({ success: true, student: user.toPublicJSON(), credentials });
});

exports.reject = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { status: 'rejected', handledBy: req.user._id, handledAt: new Date() },
    { new: true }
  );
  if (!application) throw new AppError('Ariza topilmadi', 404);
  res.status(200).json({ success: true });
});

// Admin o'zi o'quvchi qo'shadi
exports.createStudent = asyncHandler(async (req, res) => {
  const { name, phone, direction, groupId } = req.body;
  const { user, credentials } = await createStudentAccount({ name, phone, direction, groupId });
  res.status(201).json({ success: true, student: user.toPublicJSON(), credentials });
});


