const mongoose = require('mongoose');
const Battle = require('../models/Battle');
const BattleQuestion = require('../models/BattleQuestion');
const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const AppError = require('../utils/AppError');
const { isPremium, BATTLE_MULTIPLIER } = require('./premiumService');

const { DIRECTIONS } = BattleQuestion;

const QUESTIONS_PER_BATTLE = 5;
const TIME_PER_QUESTION = 20; // soniya
const GRACE_SECONDS = 3; // tarmoq kechikishi uchun
const BASE_POINTS = 100;
const SPEED_BONUS = 50;
const WAITING_STALE_MS = 15000;

const REWARDS = {
  win: { coins: 20, xp: 30 },
  draw: { coins: 10, xp: 15 },
  loss: { coins: 0, xp: 5 },
};

// Botdan yutish osonroq, shuning uchun mukofot kamroq va reyting statistikasiga yozilmaydi
const BOT_REWARDS = {
  win: { coins: 5, xp: 10 },
  draw: { coins: 2, xp: 5 },
  loss: { coins: 0, xp: 2 },
};
const BOT_ACCURACY = { easy: 0.7, medium: 0.55, hard: 0.4 };
const BOT_EMAIL = 'probot@proline.local';

const PLAYER_FIELDS = 'name avatar direction xp coinBalance battleStats role';

const idEq = (a, b) => String(a?._id || a) === String(b?._id || b);

const findPlayer = (battle, userId) => battle.players.find((p) => idEq(p.user, userId));

const battleDeadline = (battle) =>
  new Date(
    battle.startedAt.getTime() +
      battle.questions.length * (battle.timePerQuestion + GRACE_SECONDS) * 1000 +
      5000
  );

const assertDirection = (direction) => {
  if (!DIRECTIONS.includes(direction)) {
    throw new AppError("Noto'g'ri fan tanlandi", 400);
  }
};

const pickQuestions = async (direction) => {
  const sampled = await BattleQuestion.aggregate([
    { $match: { direction, isActive: true } },
    { $sample: { size: QUESTIONS_PER_BATTLE } },
    { $project: { _id: 1 } },
  ]);
  if (sampled.length < QUESTIONS_PER_BATTLE) {
    throw new AppError(
      `Bu yo'nalishda savollar yetarli emas (kamida ${QUESTIONS_PER_BATTLE} ta kerak). Admin savol qo'shishi kerak.`,
      400
    );
  }
  return sampled.map((q) => q._id);
};

const grantReward = async (userId, outcome, battleId, isBot = false) => {
  const base = (isBot ? BOT_REWARDS : REWARDS)[outcome];
  // Premium: battle coinlari 1.5 barobar
  const owner = await User.findById(userId).select('premiumUntil');
  const premium = isPremium(owner);
  const reward = { ...base, coins: premium ? Math.round(base.coins * BATTLE_MULTIPLIER) : base.coins };
  const statKey = { win: 'wins', draw: 'draws', loss: 'losses' }[outcome];
  const inc = { coinBalance: reward.coins, xp: reward.xp };
  if (!isBot) inc[`battleStats.${statKey}`] = 1;
  const user = await User.findByIdAndUpdate(userId, { $inc: inc }, { new: true });
  if (user && reward.coins > 0) {
    await CoinTransaction.create({
      user: userId,
      type: 'earn',
      amount: reward.coins,
      description: `${isBot ? 'Bot bilan battle' : 'Battle'}: ${outcome === 'win' ? "g'alaba" : 'durang'}${premium ? ' (Premium ×1.5)' : ''}`,
      reference: battleId,
      referenceModel: 'Battle',
      balanceAfter: user.coinBalance,
    });
  }
};

// Battle'ni yakunlaydi. Faqat bitta so'rov "active" -> "finished" o'tishini qo'lga kiritadi,
// shuning uchun mukofot ikki marta berilmaydi.
const finalize = async (battleId) => {
  const claimed = await Battle.findOneAndUpdate(
    { _id: battleId, status: 'active' },
    { $set: { status: 'finished', finishedAt: new Date() } },
    { new: true }
  );
  if (!claimed) return Battle.findById(battleId);

  claimed.players.forEach((p) => {
    p.finished = true;
  });
  const [a, b] = claimed.players;
  if (a.score === b.score) {
    claimed.isDraw = true;
  } else {
    claimed.winner = a.score > b.score ? a.user : b.user;
  }
  await claimed.save();

  if (claimed.isBot) {
    // Faqat o'quvchi (players[0]) mukofot oladi
    let outcome = 'loss';
    if (claimed.isDraw) outcome = 'draw';
    else if (idEq(claimed.winner, a.user)) outcome = 'win';
    await grantReward(a.user, outcome, claimed._id, true);
  } else if (claimed.isDraw) {
    await Promise.all([grantReward(a.user, 'draw', claimed._id), grantReward(b.user, 'draw', claimed._id)]);
  } else {
    const loser = idEq(claimed.winner, a.user) ? b.user : a.user;
    await Promise.all([
      grantReward(claimed.winner, 'win', claimed._id),
      grantReward(loser, 'loss', claimed._id),
    ]);
  }
  return claimed;
};

// Bot o'yinchisining vaqti kelgan javoblarini qo'llaydi (hujjatni o'zgartiradi, saqlamaydi)
const applyBotAnswers = (battle, plan) => {
  if (!battle.isBot || battle.status !== 'active' || !plan?.length) return false;
  const bot = battle.players[1];
  const elapsed = Date.now() - battle.startedAt.getTime();
  let changed = false;
  while (bot.answers.length < plan.length && plan[bot.answers.length].at <= elapsed) {
    const step = plan[bot.answers.length];
    bot.answers.push({ index: bot.answers.length, option: step.option, correct: step.correct, points: step.points });
    bot.score += step.points;
    if (step.correct) bot.correctCount += 1;
    changed = true;
  }
  if (bot.answers.length >= plan.length) bot.finished = true;
  return changed;
};

const advanceBot = async (battleId) => {
  const battle = await Battle.findById(battleId).select('+botPlan');
  if (!battle || !battle.isBot) return;
  if (applyBotAnswers(battle, battle.botPlan)) await battle.save();
  if (battle.status === 'active' && battle.players.every((p) => p.finished)) await finalize(battle._id);
};

const getBotUser = async () => {
  let bot = await User.findOne({ email: BOT_EMAIL });
  if (!bot) {
    bot = await User.create({
      name: 'ProBot',
      email: BOT_EMAIL,
      password: require('crypto').randomBytes(24).toString('hex'),
      role: 'bot',
    });
  }
  return bot;
};

const buildBotPlan = (questions, timePerQuestion) => {
  let at = 0;
  return questions.map((q) => {
    const seconds = 3 + Math.random() * (q.difficulty === 'hard' ? 14 : 11);
    at += Math.round(seconds * 1000);
    const correct = Math.random() < (BOT_ACCURACY[q.difficulty] || 0.6);
    const wrongOptions = q.options.map((_, i) => i).filter((i) => i !== q.correctIndex);
    const option = correct ? q.correctIndex : wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    const points = correct
      ? BASE_POINTS + Math.round((SPEED_BONUS * Math.max(0, timePerQuestion - seconds)) / timePerQuestion)
      : 0;
    return { at, correct, option, points };
  });
};

const finalizeIfExpired = async (battle) => {
  if (battle.status === 'active' && Date.now() > battleDeadline(battle).getTime()) {
    return finalize(battle._id);
  }
  return battle;
};

// Mijozga yuboriladigan ko'rinish: faol battle'da to'g'ri javoblar yashiriladi,
// raqibning qaysi variantni tanlagani ko'rsatilmaydi.
const toClientView = (battle, userId) => {
  const obj = battle.toObject();
  const me = obj.players.find((p) => idEq(p.user, userId));
  const finished = obj.status === 'finished';
  const myAnswers = me ? me.answers : [];

  obj.questions = (obj.questions || []).map((q, i) => {
    if (!q || !q.text) return q;
    const answered = myAnswers.some((a) => a.index === i);
    const view = { _id: q._id, text: q.text, code: q.code, options: q.options, difficulty: q.difficulty };
    if (finished || answered) view.correctIndex = q.correctIndex;
    return view;
  });

  obj.players = obj.players.map((p) => {
    const isMe = idEq(p.user, userId);
    return {
      user: p.user,
      score: p.score,
      correctCount: p.correctCount,
      answeredCount: p.answers.length,
      finished: p.finished,
      isMe,
      isBot: obj.isBot && !isMe,
      // joriy savol qachon ko'rsatilgani — mijoz taymerini server bilan moslash uchun
      questionShownAt: isMe ? p.questionShownAt || obj.startedAt : undefined,
      answers: isMe || finished ? p.answers : undefined,
    };
  });

  delete obj.botPlan;
  obj.questionCount = battle.questions.length;
  obj.rewards = obj.isBot ? BOT_REWARDS : REWARDS;
  obj.serverTime = new Date();
  return obj;
};

const populateBattle = (query) =>
  query.populate('players.user', PLAYER_FIELDS).populate('questions').populate('winner', 'name avatar');

const battleService = {
  DIRECTIONS,
  REWARDS,
  BOT_REWARDS,

  // Bot bilan o'yin: raqib kutmasdan darhol boshlanadi
  async startBot(userId, direction) {
    assertDirection(direction);
    const existing = await Battle.findOne({ 'players.user': userId, status: { $in: ['waiting', 'active'] } });
    if (existing) {
      if (existing.status === 'waiting') {
        await Battle.updateOne({ _id: existing._id, status: 'waiting' }, { $set: { status: 'cancelled' } });
      } else {
        const fresh = await finalizeIfExpired(existing);
        if (fresh.status === 'active') return fresh;
      }
    }
    const ids = await pickQuestions(direction);
    const docs = await BattleQuestion.find({ _id: { $in: ids } });
    const questions = ids.map((id) => docs.find((d) => idEq(d._id, id)));
    const bot = await getBotUser();
    const now = new Date();
    return Battle.create({
      direction,
      status: 'active',
      isBot: true,
      questions: ids,
      timePerQuestion: TIME_PER_QUESTION,
      startedAt: now,
      players: [{ user: userId, questionShownAt: now }, { user: bot._id }],
      botPlan: buildBotPlan(questions, TIME_PER_QUESTION),
    });
  },

  async findMatch(userId, direction) {
    assertDirection(direction);

    // Foydalanuvchining tugallanmagan battle'i bo'lsa, o'shani qaytaramiz
    const existing = await Battle.findOne({
      'players.user': userId,
      status: { $in: ['waiting', 'active'] },
    });
    if (existing) {
      const fresh = await finalizeIfExpired(existing);
      if (fresh.status === 'waiting' || fresh.status === 'active') return fresh;
    }

    const now = new Date();
    // Kutayotgan raqibga atomik ravishda qo'shilish
    const joined = await Battle.findOneAndUpdate(
      {
        status: 'waiting',
        direction,
        'players.user': { $ne: new mongoose.Types.ObjectId(String(userId)) },
        players: { $size: 1 },
        // faqat hozir sahifada turgan (so'nggi soniyalarda so'rov yuborgan) raqibga qo'shilamiz
        waitingPing: { $gte: new Date(now.getTime() - WAITING_STALE_MS) },
      },
      {
        $push: { players: { user: userId, questionShownAt: now } },
        $set: { status: 'active', startedAt: now },
      },
      { new: true, sort: { createdAt: 1 } }
    );
    if (joined) return joined;

    const questions = await pickQuestions(direction);
    return Battle.create({
      direction,
      questions,
      timePerQuestion: TIME_PER_QUESTION,
      players: [{ user: userId }],
      waitingPing: now,
    });
  },

  async getForUser(battleId, userId, isAdmin = false) {
    let battle = await Battle.findById(battleId);
    if (!battle) throw new AppError('Battle topilmadi', 404);
    if (!isAdmin && !findPlayer(battle, userId)) {
      throw new AppError("Siz bu battle ishtirokchisi emassiz", 403);
    }
    if (battle.status === 'waiting') {
      await Battle.updateOne({ _id: battle._id }, { $set: { waitingPing: new Date() } });
    }
    if (battle.isBot) await advanceBot(battle._id);
    battle = await Battle.findById(battleId);
    await finalizeIfExpired(battle);
    battle = await populateBattle(Battle.findById(battleId));
    return toClientView(battle, userId);
  },

  async cancel(battleId, userId) {
    const battle = await Battle.findOneAndUpdate(
      { _id: battleId, status: 'waiting', 'players.0.user': userId },
      { $set: { status: 'cancelled' } },
      { new: true }
    );
    if (!battle) throw new AppError("Battle'ni bekor qilib bo'lmaydi", 400);
    return battle;
  },

  async answer(battleId, userId, { index, option }) {
    const battle = await Battle.findById(battleId).populate('questions');
    if (!battle) throw new AppError('Battle topilmadi', 404);
    if (battle.status !== 'active') throw new AppError('Battle faol emas', 400);

    const player = findPlayer(battle, userId);
    if (!player) throw new AppError("Siz bu battle ishtirokchisi emassiz", 403);
    if (player.finished) throw new AppError('Siz allaqachon barcha savollarga javob bergansiz', 400);

    const expectedIndex = player.answers.length;
    if (Number(index) !== expectedIndex) {
      throw new AppError('Savol tartibi buzildi', 400);
    }

    const question = battle.questions[expectedIndex];
    const optionNum = Number.isInteger(Number(option)) ? Number(option) : -1;
    const shownAt = player.questionShownAt || battle.startedAt;
    const elapsed = (Date.now() - shownAt.getTime()) / 1000;
    const inTime = elapsed <= battle.timePerQuestion + GRACE_SECONDS;
    const correct = inTime && optionNum === question.correctIndex;

    let points = 0;
    if (correct) {
      const remaining = Math.max(0, battle.timePerQuestion - elapsed);
      points = BASE_POINTS + Math.round((SPEED_BONUS * remaining) / battle.timePerQuestion);
    }

    player.answers.push({ index: expectedIndex, option: optionNum, correct, points });
    player.score += points;
    if (correct) player.correctCount += 1;
    player.questionShownAt = new Date();
    if (player.answers.length >= battle.questions.length) player.finished = true;

    await battle.save();

    if (battle.isBot) {
      await advanceBot(battle._id);
    } else if (battle.players.every((p) => p.finished)) {
      await finalize(battle._id);
    }

    return { correct, correctIndex: question.correctIndex, points, score: player.score };
  },

  async history(userId, { page = 1, limit = 10 } = {}) {
    const query = { 'players.user': userId, status: 'finished' };
    const skip = (Number(page) - 1) * Number(limit);
    const [battles, total] = await Promise.all([
      Battle.find(query)
        .sort({ finishedAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .select('-questions')
        .populate('players.user', 'name avatar direction'),
      Battle.countDocuments(query),
    ]);
    const items = battles.map((b) => {
      const me = b.players.find((p) => idEq(p.user, userId));
      const opponent = b.players.find((p) => !idEq(p.user, userId));
      let result = 'loss';
      if (b.isDraw) result = 'draw';
      else if (idEq(b.winner, userId)) result = 'win';
      return {
        _id: b._id,
        direction: b.direction,
        finishedAt: b.finishedAt,
        result,
        myScore: me?.score || 0,
        opponentScore: opponent?.score || 0,
        opponent: opponent?.user || null,
        isBot: Boolean(b.isBot),
      };
    });
    return { battles: items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) };
  },

  async stats(userId) {
    const user = await User.findById(userId).select('battleStats xp coinBalance direction');
    if (!user) throw new AppError('Foydalanuvchi topilmadi', 404);
    const { wins = 0, losses = 0, draws = 0 } = user.battleStats || {};
    const total = wins + losses + draws;
    const rank = (await User.countDocuments({ role: 'user', xp: { $gt: user.xp } })) + 1;
    const waitingByDirection = await Battle.aggregate([
      { $match: { status: 'waiting' } },
      { $group: { _id: '$direction', count: { $sum: 1 } } },
    ]);
    return {
      wins,
      losses,
      draws,
      total,
      winRate: total ? Math.round((wins / total) * 100) : 0,
      xp: user.xp,
      coinBalance: user.coinBalance,
      direction: user.direction,
      rank,
      waiting: Object.fromEntries(waitingByDirection.map((w) => [w._id, w.count])),
    };
  },

  // ---- Admin ----
  async listQuestions({ direction, page = 1, limit = 20, search } = {}) {
    const query = {};
    if (direction) query.direction = direction;
    if (search) query.text = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const skip = (Number(page) - 1) * Number(limit);
    const [questions, total] = await Promise.all([
      BattleQuestion.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      BattleQuestion.countDocuments(query),
    ]);
    const counts = await BattleQuestion.aggregate([{ $group: { _id: '$direction', count: { $sum: 1 } } }]);
    return {
      questions,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
    };
  },

  async createQuestion(data) {
    const { direction, text, code, options, correctIndex, difficulty, isActive } = data;
    return BattleQuestion.create({ direction, text, code, options, correctIndex, difficulty, isActive });
  },

  async updateQuestion(id, data) {
    const allowed = ['direction', 'text', 'code', 'options', 'correctIndex', 'difficulty', 'isActive'];
    const question = await BattleQuestion.findById(id);
    if (!question) throw new AppError('Savol topilmadi', 404);
    allowed.forEach((k) => {
      if (data[k] !== undefined) question[k] = data[k];
    });
    await question.save();
    return question;
  },

  async deleteQuestion(id) {
    const question = await BattleQuestion.findByIdAndDelete(id);
    if (!question) throw new AppError('Savol topilmadi', 404);
  },

  async listBattles({ status, direction, page = 1, limit = 20 } = {}) {
    const query = {};
    if (status) query.status = status;
    if (direction) query.direction = direction;
    const skip = (Number(page) - 1) * Number(limit);
    const [battles, total] = await Promise.all([
      Battle.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .select('-questions')
        .populate('players.user', 'name email')
        .populate('winner', 'name'),
      Battle.countDocuments(query),
    ]);
    return { battles, total, page: Number(page), pages: Math.ceil(total / Number(limit)) };
  },
};

module.exports = battleService;
