// Fon vazifalari: oylik to'lov kuni kelganda o'quvchiga BITTA push-eslatma yuboriladi.
const User = require('../models/User');
const { isDbConnected } = require('../config/db');
const { todayKey, nowTime } = require('../utils/schedule');
const { statusOf } = require('./personalBillingService');
const { sendToUser } = require('./pushService');

const INTERVAL_MS = 10 * 60 * 1000;
const SEND_FROM = '09:00'; // tunda bezovta qilmaymiz

const formatSum = (n) => `${new Intl.NumberFormat('ru-RU').format(n || 0)} so‘m`;

const billingReminders = async () => {
  if (!isDbConnected() || nowTime() < SEND_FROM) return;
  const today = todayKey();
  const users = await User.find({
    role: 'user',
    isBlocked: false,
    'billing.amount': { $gt: 0 },
    'billing.nextDue': { $ne: null, $lte: today },
    $expr: { $ne: ['$billing.notifiedFor', '$billing.nextDue'] },
  })
    .select('name billing')
    .limit(500);

  for (const user of users) {
    const st = await statusOf(user);
    if (!st.active || st.debt <= 0) continue;
    const sent = await sendToUser(user._id, {
      title: 'ProLine · Oylik to‘lov',
      body: `Bugun oylik to‘lov kuni: ${formatSum(st.debt)}. ${st.graceUntil} gacha to‘lang, aks holda do‘kon yopiladi. Adminga borib Click yoki naqd to‘lang.`,
      url: '/user/payments',
      tag: `billing-${st.dueDate}`,
    });
    // Faqat bitta eslatma: qurilmaga yetib borgach belgilab qo'yamiz
    if (sent > 0) await User.updateOne({ _id: user._id }, { $set: { 'billing.notifiedFor': st.dueDate } });
  }
};

const start = () => {
  const run = () => billingReminders().catch((e) => console.error('Eslatma xatosi:', e.message));
  setTimeout(run, 15000);
  setInterval(run, INTERVAL_MS);
};

module.exports = { start, billingReminders };
