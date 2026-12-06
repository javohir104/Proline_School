const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { DIRECTIONS } = require('../config/directions');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ism majburiy'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    // Admin va eski akkauntlar email bilan kiradi; o'quvchi/ustozlarga avtomatik login beriladi
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Iltimos, to`g`ri email manzilni kiriting'],
    },
    // 8 xonali raqamli login (avtomatik)
    login: {
      type: String,
      unique: true,
      sparse: true,
      match: [/^\d{8}$/, "Login 8 ta raqam bo'lishi kerak"],
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    password: {
      type: String,
      required: [true, 'Parol majburiy'],
      minlength: 5,
      select: false,
    },
    role: {
      type: String,
      // user = o'quvchi, teacher = ustoz, admin = administrator, bot = battle boti
      enum: ['user', 'teacher', 'admin', 'bot'],
      default: 'user',
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    avatar: {
      type: String,
      default: null,
    },
    coinBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    language: {
      type: String,
      enum: ['uz', 'ru', 'en'],
      default: 'uz',
    },
    // O'quvchi o'qiyotgan fan (battle yo'nalishi)
    direction: {
      type: String,
      enum: DIRECTIONS,
      default: 'math',
    },
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    battleStats: {
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      draws: { type: Number, default: 0 },
    },
    refreshToken: {
      type: String,
      default: null,
      select: false,
    },
    // Avtomatik berilgan parol (5 raqam) — faqat admin ko'radi. Foydalanuvchi o'zi parolni almashtirsa tozalanadi.
    plainPassword: {
      type: String,
      default: null,
      select: false,
    },
    // ProLine Premium: shu sanagacha faol
    premiumUntil: {
      type: Date,
      default: null,
    },
    // Premium: avatar ramkasi rangi
    premiumFrame: {
      type: String,
      enum: ['gold', 'violet', 'emerald', 'rose', 'sky'],
      default: 'gold',
    },
    // Shaxsiy oylik to'lov (admin belgilaydi): summa va navbatdagi to'lov sanasi
    billing: {
      amount: { type: Number, min: 0, default: 0 }, // so'm
      nextDue: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
      day: { type: Number, min: 1, max: 31, default: null }, // har oyning shu kuni
      notifiedFor: { type: String, default: null }, // eslatma yuborilgan to'lov sanasi (bitta eslatma)
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });
userSchema.index({ coinBalance: -1 });
userSchema.index({ xp: -1 });
userSchema.index({ direction: 1 });
userSchema.index({ 'billing.nextDue': 1 });

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.isPremium = function () {
  return Boolean(this.premiumUntil && this.premiumUntil > new Date());
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.plainPassword;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
