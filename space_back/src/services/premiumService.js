const User = require('../models/User');
const Attendance = require('../models/Attendance');
const CoinTransaction = require('../models/CoinTransaction');
const AppError = require('../utils/AppError');
const { todayKey, shiftMonth, currentMonthKey } = require('../utils/schedule');

const PRICE = Number(process.env.PREMIUM_PRICE) || 399;
const DAYS = Number(process.env.PREMIUM_DAYS) || 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const FRAMES = ['gold', 'violet', 'emerald', 'rose', 'sky'];

// Premium imkoniyatlari (koeffitsientlar)
const ATTENDANCE_COINS = { normal: 1, premium: 2 };
const BATTLE_MULTIPLIER = 1.5;

const isPremium = (user) => Boolean(user?.premiumUntil && new Date(user.premiumUntil) > new Date());

const info = (user) => ({
  price: PRICE,
  days: DAYS,
  isPremium: isPremium(user),
  premiumUntil: user?.premiumUntil || null,
  frame: user?.premiumFrame || 'gold',
  frames: FRAMES,
});

// 399 coin -> 30 kun. Premium faol bo'lsa muddati uzaytiriladi. Do'kon bloki bunga ta'sir qilmaydi.
const buy = async (userId) => {
  const now = new Date();
  const user = await User.findOneAndUpdate(
    { _id: userId, role: 'user', coinBalance: { $gte: PRICE } },
    [
      {
        $set: {
          coinBalance: { $subtract: ['$coinBalance', PRICE] },
          premiumUntil: {
            $add: [{ $cond: [{ $gt: ['$premiumUntil', now] }, '$premiumUntil', now] }, DAYS * DAY_MS],
          },
        },
      },
    ],
    { new: true }
  );
  if (!user) {
    const exists = await User.exists({ _id: userId, role: 'user' });
    if (!exists) throw new AppError('Premium faqat o‘quvchilar uchun', 400);
    throw new AppError(`Coin yetarli emas: Premium ${PRICE} coin`, 400);
  }
  await CoinTransaction.create({
    user: userId,
    type: 'spend',
    amount: PRICE,
    description: `ProLine Premium (${DAYS} kun)`,
    balanceAfter: user.coinBalance,
  });
  return user;
};

const setFrame = async (userId, frame) => {
  if (!FRAMES.includes(frame)) throw new AppError('Ramka topilmadi', 400);
  const user = await User.findById(userId);
  if (!isPremium(user)) throw new AppError('Bu imkoniyat faqat Premium uchun', 403);
  user.premiumFrame = frame;
  await user.save();
  return user;
};

// Premium: shaxsiy statistika
const stats = async (userId) => {
  const user = await User.findById(userId).select('premiumUntil battleStats xp coinBalance createdAt');
  if (!isPremium(user)) throw new AppError('Statistika faqat Premium uchun', 403);

  // Oxirgi 6 oy davomati
  const now = currentMonthKey();
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(now, i - 5));
  const att = await Attendance.aggregate([
    { $match: { student: user._id, status: { $in: ['present', 'absent'] }, date: { $gte: `${months[0]}-01` } } },
    { $group: { _id: { m: { $substr: ['$date', 0, 7] }, s: '$status' }, n: { $sum: 1 } } },
  ]);
  const attendance = months.map((m) => {
    const present = att.find((a) => a._id.m === m && a._id.s === 'present')?.n || 0;
    const absent = att.find((a) => a._id.m === m && a._id.s === 'absent')?.n || 0;
    return { month: m, present, absent, rate: present + absent ? Math.round((present / (present + absent)) * 100) : null };
  });
  const totalPresent = attendance.reduce((s, a) => s + a.present, 0);
  const totalAll = attendance.reduce((s, a) => s + a.present + a.absent, 0);

  // Oxirgi 30 kun coin (kunma-kun)
  const [y, m, d] = todayKey().split('-').map(Number);
  const startMs = Date.UTC(y, m - 1, d) - 29 * DAY_MS;
  const tx = await CoinTransaction.aggregate([
    { $match: { user: user._id, createdAt: { $gte: new Date(startMs - 5 * 60 * 60 * 1000) } } },
    {
      $group: {
        _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Tashkent' } }, type: '$type' },
        sum: { $sum: '$amount' },
      },
    },
  ]);
  const coins = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(startMs + i * DAY_MS).toISOString().slice(0, 10);
    return {
      day,
      earn: tx.find((x) => x._id.day === day && x._id.type === 'earn')?.sum || 0,
      spend: tx.find((x) => x._id.day === day && x._id.type === 'spend')?.sum || 0,
    };
  });

  const bs = user.battleStats || {};
  const games = (bs.wins || 0) + (bs.losses || 0) + (bs.draws || 0);
  return {
    attendance,
    attendanceRate: totalAll ? Math.round((totalPresent / totalAll) * 100) : null,
    lessonsAttended: totalPresent,
    coins,
    earned30: coins.reduce((s, c) => s + c.earn, 0),
    battle: { ...bs, games, winRate: games ? Math.round(((bs.wins || 0) / games) * 100) : null },
    xp: user.xp,
  };
};

module.exports = { PRICE, DAYS, FRAMES, ATTENDANCE_COINS, BATTLE_MULTIPLIER, isPremium, info, buy, setFrame, stats };
