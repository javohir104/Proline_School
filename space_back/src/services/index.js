const User = require('../models/User');
const Course = require('../models/Course');
const Test = require('../models/Test');
const Question = require('../models/Question');
const TestResult = require('../models/TestResult');
const ShopProduct = require('../models/ShopProduct');
const Purchase = require('../models/Purchase');
const CoinTransaction = require('../models/CoinTransaction');
const DailyTask = require('../models/DailyTask');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const authService = {
  async apply({ name, phone, direction }) {
    const Application = require('../models/Application');
    const { normalizePhone } = require('../utils/credentials');
    const normalized = normalizePhone(phone);
    if (!normalized) throw new AppError("Telefon raqam noto'g'ri", 400);
    const pending = await Application.findOne({ phone: normalized, status: 'pending' });
    if (pending) throw new AppError('Arizangiz allaqachon yuborilgan. Admin tez orada bog‘lanadi', 400);
    return Application.create({ name: String(name).trim(), phone: normalized, direction: direction || 'math' });
  },
  async login({ login, password }) {
    const value = String(login || '').trim().toLowerCase();
    if (!value || !password) throw new AppError("Login yoki parol noto'g'ri", 401);
    const query = value.includes('@') ? { email: value } : { login: value };
    const user = await User.findOne(query).select('+password');
    if (!user || user.role === 'bot') throw new AppError("Login yoki parol noto'g'ri", 401);
    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) throw new AppError("Login yoki parol noto'g'ri", 401);
    if (user.isBlocked) throw new AppError('Akkauntingiz bloklangan', 403);
    return user;
  },
};

// Coin tarixida do'kon xaridlari rasm bilan, Premium esa belgisi bilan chiqishi uchun
const attachTransactionItems = async (transactions) => {
  const purchaseIds = transactions
    .filter((tx) => tx.referenceModel === 'Purchase' && tx.reference)
    .map((tx) => tx.reference);
  const purchases = purchaseIds.length
    ? await Purchase.find({ _id: { $in: purchaseIds } }).select('product productName status').populate('product', 'name image').lean()
    : [];
  const byId = new Map(purchases.map((p) => [String(p._id), p]));
  transactions.forEach((tx) => {
    const purchase = tx.reference && byId.get(String(tx.reference));
    if (purchase) {
      tx.item = {
        kind: 'shop',
        name: purchase.product?.name || purchase.productName,
        image: purchase.product?.image || '',
        status: purchase.status,
      };
    } else if (tx.type === 'spend' && /^ProLine Premium/.test(tx.description)) {
      tx.item = { kind: 'premium', name: 'ProLine Premium' };
    }
  });
};

const userService = {
  async getProfile(userId) {
    const user = await User.findById(userId).select('-password -refreshToken');
    if (!user) throw new AppError('User not found', 404);
    return user;
  },
  async updateProfile(userId, data) {
    const allowed = ['name', 'language', 'avatar', 'direction'];
    const updates = {};
    Object.keys(data).forEach((k) => {
      if (allowed.includes(k)) updates[k] = data[k];
    });
    const user = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    }).select('-password -refreshToken');
    if (!user) throw new AppError('User not found', 404);
    return user;
  },
  async getAll({ page = 1, limit = 10, role, search, blocked }) {
    const query = {};
    if (role) query.role = role;
    if (blocked !== undefined) query.isBlocked = blocked === 'true';
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }
    const skip = (page - 1) * limit;
    const users = await User.find(query)
      .select('-password -refreshToken')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await User.countDocuments(query);
    return { users, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
  async blockUser(userId, block) {
    const user = await User.findByIdAndUpdate(
      userId,
      { isBlocked: block },
      { new: true }
    ).select('-password -refreshToken');
    if (!user) throw new AppError('User not found', 404);
    return user;
  },
  async changeRole(userId, role) {
    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select('-password -refreshToken');
    if (!user) throw new AppError('User not found', 404);
    return user;
  },
};

const courseService = {
  async create(data, teacherId) {
    return await Course.create({ ...data, teacher: teacherId });
  },
  async getAll({ page = 1, limit = 10, language, level, isPublished }) {
    const query = {};
    if (language) query.language = language;
    if (level) query.level = level;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';
    const skip = (page - 1) * limit;
    const courses = await Course.find(query)
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await Course.countDocuments(query);
    return { courses, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
  async getById(id) {
    const course = await Course.findById(id).populate('teacher', 'name email');
    if (!course) throw new AppError('Course not found', 404);
    return course;
  },
  async update(id, data, userId, isAdmin) {
    const course = await Course.findById(id);
    if (!course) throw new AppError('Course not found', 404);
    if (!isAdmin && course.teacher.toString() !== userId.toString()) {
      throw new AppError('Not authorized to update this course', 403);
    }
    Object.assign(course, data);
    await course.save();
    return course;
  },
  async delete(id, userId, isAdmin) {
    const course = await Course.findById(id);
    if (!course) throw new AppError('Course not found', 404);
    if (!isAdmin && course.teacher.toString() !== userId.toString()) {
      throw new AppError('Not authorized to delete this course', 403);
    }
    await course.remove();
    return course;
  },
};

const testService = {
  async create(data) {
    return await Test.create(data);
  },
  async getAll({ page = 1, limit = 10, course, isPublished }) {
    const query = {};
    if (course) query.course = course;
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';
    const skip = (page - 1) * limit;
    const tests = await Test.find(query)
      .populate('course', 'title language level')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await Test.countDocuments(query);
    return { tests, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
  async getById(id) {
    const test = await Test.findById(id).populate('course', 'title language level');
    if (!test) throw new AppError('Test not found', 404);
    return test;
  },
  async update(id, data) {
    const test = await Test.findByIdAndUpdate(id, data, { new: true });
    if (!test) throw new AppError('Test not found', 404);
    return test;
  },
  async delete(id) {
    const test = await Test.findById(id);
    if (!test) throw new AppError('Test not found', 404);
    await test.remove();
    return test;
  },
};

const questionService = {
  async create(testId, data) {
    const test = await Test.findById(testId);
    if (!test) throw new AppError('Test not found', 404);
    const question = await Question.create({ ...data, test: testId });
    await Test.findByIdAndUpdate(testId, { $inc: { questionsCount: 1 } });
    return question;
  },
  async getByTest(testId) {
    return await Question.find({ test: testId }).sort({ order: 1 });
  },
  async update(id, data) {
    const question = await Question.findByIdAndUpdate(id, data, { new: true });
    if (!question) throw new AppError('Question not found', 404);
    return question;
  },
  async delete(id) {
    const question = await Question.findById(id);
    if (!question) throw new AppError('Question not found', 404);
    await question.remove();
    await Test.findByIdAndUpdate(question.test, { $inc: { questionsCount: -1 } });
    return question;
  },
};

const resultService = {
  async submit(userId, testId, answers, timeSpent) {
    const test = await Test.findById(testId);
    if (!test) throw new AppError('Test not found', 404);

    const questions = await Question.find({ test: testId });
    if (questions.length === 0) throw new AppError('No questions found', 400);

    const existingResult = await TestResult.findOne({ user: userId, test: testId });
    if (existingResult) {
      throw new AppError('You have already taken this test', 400);
    }

    let correctAnswers = 0;
    const answerRecords = answers.map((ans) => {
      const question = questions.find((q) => q._id.toString() === ans.questionId);
      const correctIndex = question.options.findIndex((o) => o.isCorrect);
      const isCorrect = correctIndex === ans.selectedOptionIndex;
      if (isCorrect) correctAnswers++;
      return {
        question: question._id,
        selectedOptionIndex: ans.selectedOptionIndex,
        isCorrect,
      };
    });

    const score = Math.round((correctAnswers / questions.length) * 100);
    const passed = score >= test.passingScore;
    const coinReward = passed ? test.coinReward : 0;

    const result = await TestResult.create({
      user: userId,
      test: testId,
      score,
      totalQuestions: questions.length,
      correctAnswers,
      passed,
      timeSpent,
      coinReward,
      answers: answerRecords,
    });

    if (passed) {
      await User.findByIdAndUpdate(userId, { $inc: { coinBalance: coinReward } });
      await CoinTransaction.create({
        user: userId,
        type: 'earn',
        amount: coinReward,
        description: `Test '${test.title}' mukofoti`,
        reference: result._id,
        referenceModel: 'TestResult',
        balanceAfter: await User.findById(userId).then((u) => u.coinBalance),
      });
    }

    return result.populate('test', 'title coinReward passingScore');
  },
  async getHistory(userId, { page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;
    const results = await TestResult.find({ user: userId })
      .populate('test', 'title course coinReward')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await TestResult.countDocuments({ user: userId });
    return { results, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
  async getById(id, userId, isAdmin) {
    const result = await TestResult.findById(id).populate('test');
    if (!result) throw new AppError('Result not found', 404);
    if (!isAdmin && result.user.toString() !== userId.toString()) {
      throw new AppError('Not authorized', 403);
    }
    return result;
  },
  async getAll({ page = 1, limit = 10, user, test, passed }) {
    const query = {};
    if (user) query.user = user;
    if (test) query.test = test;
    if (passed !== undefined) query.passed = passed === 'true';
    const skip = (page - 1) * limit;
    const results = await TestResult.find(query)
      .populate('user', 'name email coinBalance')
      .populate('test', 'title course')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
    const total = await TestResult.countDocuments(query);
    return { results, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
};

const coinService = {
  async getBalance(userId) {
    const user = await User.findById(userId).select('coinBalance');
    if (!user) throw new AppError('User not found', 404);
    return { coinBalance: user.coinBalance };
  },
  async getTransactions(userId, { page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;
    const transactions = await CoinTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();
    const total = await CoinTransaction.countDocuments({ user: userId });
    await attachTransactionItems(transactions);
    return { transactions, total, page: Number(page), pages: Math.ceil(total / limit) };
  },
  async addCoins(userId, amount, description) {
    const session = await User.startSession();
    session.startTransaction();
    try {
      const user = await User.findById(userId).session(session);
      if (!user) throw new AppError('User not found', 404);
      user.coinBalance += amount;
      await user.save({ session });
      const tx = await CoinTransaction.create(
        [{
          user: userId,
          type: 'earn',
          amount,
          description,
          balanceAfter: user.coinBalance,
        }],
        { session }
      );
      await session.commitTransaction();
      return { user, transaction: tx[0] };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  },
  async subtractCoins(userId, amount, description) {
    const session = await User.startSession();
    session.startTransaction();
    try {
      const user = await User.findById(userId).session(session);
      if (!user) throw new AppError('User not found', 404);
      if (user.coinBalance < amount) throw new AppError('Insufficient balance', 400);
      user.coinBalance -= amount;
      await user.save({ session });
      const tx = await CoinTransaction.create(
        [{
          user: userId,
          type: 'spend',
          amount,
          description,
          balanceAfter: user.coinBalance,
        }],
        { session }
      );
      await session.commitTransaction();
      return { user, transaction: tx[0] };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  },
};

const shopService = require('./shopService');

const leaderboardService = {
  // type: xp | coins | wins ; direction: config/directions.js dagi fanlardan biri
  async getTop({ limit = 20, type = 'xp', direction }) {
    const sortBy = {
      xp: { xp: -1 },
      coins: { coinBalance: -1 },
      wins: { 'battleStats.wins': -1, xp: -1 },
    }[type] || { xp: -1 };
    const query = { role: 'user', isBlocked: false };
    if (require('../config/directions').DIRECTIONS.includes(direction)) query.direction = direction;
    const users = await User.find(query)
      .select('name avatar coinBalance xp direction battleStats premiumUntil premiumFrame')
      .sort(sortBy)
      .limit(Math.min(Number(limit) || 20, 100))
      .lean();
    return users.map((u, i) => ({ ...u, rank: i + 1 }));
  },
};

module.exports = {
  authService,
  userService,
  courseService,
  testService,
  questionService,
  resultService,
  coinService,
  shopService,
  leaderboardService,
};
