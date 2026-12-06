const mongoose = require('mongoose');

const dailyTaskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    type: {
      type: String,
      enum: ['login', 'complete_lesson', 'complete_test'],
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    coinReward: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

dailyTaskSchema.index({ user: 1, date: 1 }, { unique: true });
dailyTaskSchema.index({ date: 1 });

module.exports = mongoose.model('DailyTask', dailyTaskSchema);
