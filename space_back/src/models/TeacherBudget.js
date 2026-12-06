const mongoose = require('mongoose');

// Ustozning har 2 haftalik davrda bergan coinlari hisobi (atomik $inc bilan limitdan oshmaydi)
const teacherBudgetSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    periodStart: { type: String, required: true }, // YYYY-MM-DD (dushanba)
    used: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

teacherBudgetSchema.index({ teacher: 1, periodStart: 1 }, { unique: true });

module.exports = mongoose.model('TeacherBudget', teacherBudgetSchema);
