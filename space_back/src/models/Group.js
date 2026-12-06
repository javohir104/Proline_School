const mongoose = require('mongoose');
const { DIRECTIONS } = require('../config/directions');

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Guruh nomi majburiy'], trim: true, maxlength: 100 },
    direction: { type: String, enum: DIRECTIONS, required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // days: 1 = Dushanba ... 7 = Yakshanba
    schedule: {
      days: {
        type: [Number],
        validate: {
          validator: (v) => v.length > 0 && v.every((d) => Number.isInteger(d) && d >= 1 && d <= 7),
          message: 'Dars kunlarini tanlang',
        },
      },
      startTime: { type: String, match: [TIME, "Vaqt noto'g'ri"], required: true },
      endTime: { type: String, match: [TIME, "Vaqt noto'g'ri"], required: true },
    },
    price: { type: Number, min: 0, default: 0 },
    room: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: Date.now },
    members: [
      {
        _id: false,
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

groupSchema.index({ teacher: 1 });
groupSchema.index({ 'members.student': 1 });

module.exports = mongoose.model('Group', groupSchema);
