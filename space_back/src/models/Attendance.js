const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
    // status yo'q = belgi olib tashlangan (lekin coin berilgani yozuvi saqlanadi)
    status: { type: String, enum: ['present', 'absent'] },
    // Darsga kelgani uchun berilgan coin (bir marta beriladi, qayta berilmaydi)
    coinAwarded: { type: Number, default: 0 },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

attendanceSchema.index({ group: 1, student: 1, date: 1 }, { unique: true });
attendanceSchema.index({ group: 1, date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
