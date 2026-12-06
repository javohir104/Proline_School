const mongoose = require('mongoose');
const { DIRECTIONS } = require('../config/directions');

// Ro'yxatdan o'tish arizasi: odam ism + telefon yozadi, admin tasdiqlasa akkaunt avtomatik ochiladi
const applicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Ism majburiy'], trim: true, minlength: 2, maxlength: 100 },
    phone: { type: String, required: [true, 'Telefon majburiy'], trim: true },
    direction: { type: String, enum: DIRECTIONS, default: 'math' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    handledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ phone: 1 });

module.exports = mongoose.model('Application', applicationSchema);
