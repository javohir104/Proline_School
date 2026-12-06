const mongoose = require('mongoose');
const { DIRECTIONS } = require('./BattleQuestion');

const answerSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    option: { type: Number, default: -1 }, // -1 = vaqt tugadi
    correct: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    answers: { type: [answerSchema], default: [] },
    questionShownAt: { type: Date, default: null },
    finished: { type: Boolean, default: false },
  },
  { _id: false }
);

const battleSchema = new mongoose.Schema(
  {
    direction: { type: String, enum: DIRECTIONS, required: true },
    status: {
      type: String,
      enum: ['waiting', 'active', 'finished', 'cancelled'],
      default: 'waiting',
    },
    players: { type: [playerSchema], default: [] },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'BattleQuestion' }],
    timePerQuestion: { type: Number, default: 20 }, // soniya
    waitingPing: { type: Date, default: null }, // kutayotgan o'yinchi oxirgi marta qachon so'rov yuborgan
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDraw: { type: Boolean, default: false },
    // Bot bilan o'yin: botPlan — bot har bir savolga qachon (o'yin boshidan ms) va qanday javob beradi
    isBot: { type: Boolean, default: false },
    botPlan: {
      type: [
        {
          _id: false,
          at: Number,
          correct: Boolean,
          option: Number,
          points: Number,
        },
      ],
      default: undefined,
      select: false,
    },
  },
  { timestamps: true }
);

battleSchema.index({ status: 1, direction: 1, createdAt: 1 });
battleSchema.index({ 'players.user': 1, status: 1 });
battleSchema.index({ finishedAt: -1 });

module.exports = mongoose.model('Battle', battleSchema);
