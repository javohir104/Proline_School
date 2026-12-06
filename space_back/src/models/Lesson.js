const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Dars sarlavhasi majburiy'],
      trim: true,
      maxlength: 200,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    content: {
      type: String,
      default: '',
    },
    videoUrl: {
      type: String,
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

lessonSchema.index({ course: 1 });
lessonSchema.index({ order: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
