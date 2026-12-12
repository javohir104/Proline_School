const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Eski (guruh bo'yicha) to'lovlarda guruh bor; shaxsiy oylik to'lovda null
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    // Shaxsiy oylik to'lov: qaysi to'lov sanasi uchun (YYYY-MM-DD)
    dueDate: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
    month: { type: String, required: true, match: /^\d{4}-\d{2}$/ }, // YYYY-MM
    amount: { type: Number, required: true, min: 1 }, // so'm
    method: { type: String, enum: ['payme', 'click', 'cash', 'card'], required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled'], default: 'pending' },
    paidAt: { type: Date, default: null },
    note: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // To'lov tizimi ma'lumotlari
    providerTransId: { type: String, default: null },
    payme: {
      state: { type: Number, default: null }, // 1 yaratilgan, 2 bajarilgan, -1/-2 bekor
      createTime: { type: Number, default: null },
      performTime: { type: Number, default: null },
      cancelTime: { type: Number, default: null },
      reason: { type: Number, default: null },
    },
    clickPrepareId: { type: Number, default: null },
  },
  { timestamps: true }
);

paymentSchema.index({ month: 1, status: 1 });
paymentSchema.index({ student: 1, group: 1, month: 1 });
paymentSchema.index({ providerTransId: 1 }, { sparse: true });
paymentSchema.index({ student: 1, dueDate: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
