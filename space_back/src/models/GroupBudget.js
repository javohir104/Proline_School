const mongoose = require('mongoose');

// Guruhning har 2 haftalik davrdagi coin hisobi (atomik $inc bilan limitdan oshmaydi).
// Coin ustozga emas, guruhga ajratiladi: guruhga biriktirilgan ustoz shu guruh o'quvchilariga beradi.
const groupBudgetSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    periodStart: { type: String, required: true }, // YYYY-MM-DD (dushanba)
    used: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

groupBudgetSchema.index({ group: 1, periodStart: 1 }, { unique: true });

module.exports = mongoose.model('GroupBudget', groupBudgetSchema);
