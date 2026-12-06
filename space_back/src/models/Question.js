const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Savol matni majburiy'],
      trim: true,
      maxlength: 1000,
    },
    options: [
      {
        text: {
          type: String,
          required: true,
          trim: true,
          maxlength: 500,
        },
        isCorrect: {
          type: Boolean,
          default: false,
        },
      },
    ],
    order: {
      type: Number,
      default: 0,
    },
    points: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  { timestamps: true }
);

questionSchema.index({ test: 1 });
questionSchema.index({ test: 1, order: 1 });

module.exports = mongoose.model('Question', questionSchema);
