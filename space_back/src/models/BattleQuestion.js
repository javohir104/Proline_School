const mongoose = require('mongoose');

const { DIRECTIONS } = require('../config/directions');

const battleQuestionSchema = new mongoose.Schema(
  {
    direction: {
      type: String,
      enum: DIRECTIONS,
      required: [true, "Yo'nalish majburiy"],
    },
    text: {
      type: String,
      required: [true, 'Savol matni majburiy'],
      trim: true,
      maxlength: 1000,
    },
    // Ixtiyoriy kod parchasi (masalan: "bu kod nimani chiqaradi?")
    code: {
      type: String,
      default: '',
      maxlength: 3000,
    },
    options: {
      type: [{ type: String, trim: true, maxlength: 300 }],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.length <= 6,
        message: "Variantlar soni 2 tadan 6 tagacha bo'lishi kerak",
      },
    },
    correctIndex: {
      type: Number,
      required: [true, "To'g'ri javob indeksi majburiy"],
      min: 0,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

battleQuestionSchema.pre('validate', function (next) {
  if (this.options && this.correctIndex >= this.options.length) {
    this.invalidate('correctIndex', "To'g'ri javob indeksi variantlar sonidan kichik bo'lishi kerak");
  }
  next();
});

battleQuestionSchema.index({ direction: 1, isActive: 1 });

module.exports = mongoose.model('BattleQuestion', battleQuestionSchema);
module.exports.DIRECTIONS = DIRECTIONS;
