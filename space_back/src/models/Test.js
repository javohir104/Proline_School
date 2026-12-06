const mongoose = require('mongoose');

const testSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Test sarlavhasi majburiy'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    timer: {
      type: Number,
      default: 60,
    },
    passingScore: {
      type: Number,
      default: 70,
      min: 0,
      max: 100,
    },
    coinReward: {
      type: Number,
      default: 10,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    questionsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

testSchema.index({ course: 1 });
testSchema.index({ lesson: 1 });
testSchema.index({ isPublished: 1 });

module.exports = mongoose.model('Test', testSchema);
