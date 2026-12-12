const crypto = require('crypto');
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Group = require('../models/Group');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { studentBilling, debtors, paidFor, firstBillableMonth } = require('../services/billingService');
const { currentMonthKey, isValidMonthKey } = require('../utils/schedule');
const User = require('../models/User');
const personal = require('../services/personalBillingService');

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
const returnUrl = () => `${clientUrl()}/user/payments?status=success`;

const markPaid = async (payment) => {
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();
  // Shaxsiy oylik to'lov to'liq yopilsa — keyingi oyga o'tadi, do'kon blokdan chiqadi
  if (payment.dueDate) await personal.settle(payment.student);
};

// ================= Admin =================
exports.adminList = asyncHandler(async (req, res) => {
  const month = isValidMonthKey(req.query.month) ? req.query.month : currentMonthKey();
  const payments = await Payment.find({ month, status: { $in: ['paid', 'cancelled'] } })
    .populate('student', 'name phone login')
    .populate('group', 'name')
    .sort({ paidAt: -1, createdAt: -1 })
    .lean();
  const paid = payments.filter((p) => p.status === 'paid');
  res.status(200).json({
    success: true,
    payments,
    summary: { paidSum: paid.reduce((s, p) => s + p.amount, 0), count: paid.length },
  });
});

exports.adminDebtors = asyncHandler(async (req, res) => {
  const month = isValidMonthKey(req.query.month) ? req.query.month : currentMonthKey();
  res.status(200).json({ success: true, debtors: await debtors(month) });
});

// Hamma o'quvchilar: oylik to'lov summasi, sanasi, holati
exports.adminBilling = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, students: await personal.listAll({ search: req.query.search }), graceDays: personal.GRACE_DAYS });
});

// { amount, nextDue: 'YYYY-MM-DD' | null }
exports.adminSetBilling = asyncHandler(async (req, res) => {
  const billing = await personal.setBilling(req.params.userId, { amount: req.body.amount, nextDue: req.body.nextDue });
  res.status(200).json({ success: true, billing });
});

// Naqd / terminal orqali to'lovni qo'lda kiritish
exports.adminCreate = asyncHandler(async (req, res) => {
  const { student, group, month, amount, method, note } = req.body;
  // Guruhsiz = shaxsiy oylik to'lov (o'quvchining navbatdagi to'lov sanasiga yoziladi)
  if (!group) {
    if (!['cash', 'card'].includes(method)) throw new AppError('To‘lov usuli noto‘g‘ri', 400);
    const sum = Math.round(Number(amount));
    if (!sum || sum < 1) throw new AppError('Summani kiriting', 400);
    if (!mongoose.isValidObjectId(student)) throw new AppError('O‘quvchi topilmadi', 404);
    const user = await User.findOne({ _id: student, role: 'user' }).select('billing');
    if (!user) throw new AppError('O‘quvchi topilmadi', 404);
    if (!user.billing?.nextDue || !user.billing?.amount) throw new AppError('Avval oylik to‘lov summasi va sanasini belgilang', 400);
    const dueDate = user.billing.nextDue;
    const payment = await Payment.create({
      student, dueDate, month: dueDate.slice(0, 7), amount: sum, method, note: note || '', status: 'paid', paidAt: new Date(), createdBy: req.user._id,
    });
    await personal.settle(student);
    return res.status(201).json({ success: true, payment, billing: await personal.statusOfId(student) });
  }
  if (!isValidMonthKey(month)) throw new AppError('Oy noto‘g‘ri', 400);
  if (!['cash', 'card'].includes(method)) throw new AppError('To‘lov usuli noto‘g‘ri', 400);
  const sum = Math.round(Number(amount));
  if (!sum || sum < 1) throw new AppError('Summani kiriting', 400);
  if (!mongoose.isValidObjectId(student) || !mongoose.isValidObjectId(group)) throw new AppError('Ma’lumot noto‘g‘ri', 400);
  const g = await Group.exists({ _id: group, 'members.student': student });
  if (!g) throw new AppError('O‘quvchi bu guruhda emas', 400);
  const payment = await Payment.create({
    student, group, month, amount: sum, method, note: note || '', status: 'paid', paidAt: new Date(), createdBy: req.user._id,
  });
  res.status(201).json({ success: true, payment });
});

// ================= O'quvchi =================
exports.my = asyncHandler(async (req, res) => {
  const [billing, payments] = await Promise.all([
    personal.statusOf(req.user),
    Payment.find({ student: req.user._id, status: 'paid' }).populate('group', 'name').sort({ paidAt: -1 }).limit(50).lean(),
  ]);
  res.status(200).json({ success: true, billing, payments });
});

// Yengil so'rov: banner va do'kon bloki uchun
exports.status = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, billing: await personal.statusOf(req.user) });
});

const paymeConfigured = () => Boolean(process.env.PAYME_MERCHANT_ID && process.env.PAYME_KEY);
const clickConfigured = () => Boolean(process.env.CLICK_SERVICE_ID && process.env.CLICK_MERCHANT_ID && process.env.CLICK_SECRET_KEY);

// To'lov sahifasi manzili (Payme / Click). Kalitlar yo'q bo'lsa development'da darhol "to'langan" qilinadi.
const startCheckout = async (res, payment, provider) => {
  const configured = provider === 'payme' ? paymeConfigured() : clickConfigured();
  if (!configured) {
    if (process.env.NODE_ENV === 'production') {
      payment.status = 'failed';
      await payment.save();
      throw new AppError('Online to‘lov hozircha sozlanmagan', 503);
    }
    payment.note = 'TEST rejim';
    await markPaid(payment);
    return res.status(200).json({ success: true, url: returnUrl(), test: true });
  }
  let url;
  if (provider === 'payme') {
    const base = process.env.PAYME_TEST === 'true' ? 'https://checkout.test.paycom.uz' : 'https://checkout.paycom.uz';
    const params = `m=${process.env.PAYME_MERCHANT_ID};ac.order_id=${payment._id};a=${payment.amount * 100};c=${returnUrl()}`;
    url = `${base}/${Buffer.from(params).toString('base64')}`;
  } else {
    const q = new URLSearchParams({
      service_id: process.env.CLICK_SERVICE_ID,
      merchant_id: process.env.CLICK_MERCHANT_ID,
      amount: String(payment.amount),
      transaction_param: String(payment._id),
      return_url: returnUrl(),
    });
    url = `https://my.click.uz/services/pay?${q}`;
  }
  return res.status(200).json({ success: true, url });
};

// Shaxsiy oylik to'lov: navbatdagi to'lov sanasi uchun qolgan summa
const personalCheckout = async (req, res, provider) => {
  const st = await personal.statusOf(req.user);
  if (!st.active) throw new AppError('Oylik to‘lov hali belgilanmagan', 400);
  if (st.debt <= 0) throw new AppError('Bu oy to‘langan', 400);
  await Payment.updateMany(
    { student: req.user._id, dueDate: st.dueDate, status: 'pending', providerTransId: null },
    { status: 'cancelled' }
  );
  const payment = await Payment.create({
    student: req.user._id, dueDate: st.dueDate, month: st.dueDate.slice(0, 7), amount: st.debt, method: provider, status: 'pending',
  });
  return startCheckout(res, payment, provider);
};

// { group, month, provider } -> { url }
exports.checkout = asyncHandler(async (req, res) => {
  // Online to'lov hali ishga tushmagan: .env'da ONLINE_PAYMENTS=true bo'lmaguncha Payme/Click'ga yo'naltirmaymiz
  if (process.env.ONLINE_PAYMENTS !== 'true') throw new AppError('Online to‘lov hali qo‘shilmagan. Adminga borib Click yoki naqd to‘lov qiling', 503);
  const { group: groupId, month, provider } = req.body;
  if (!['payme', 'click'].includes(provider)) throw new AppError('To‘lov tizimini tanlang', 400);
  if (!groupId) return personalCheckout(req, res, provider);
  if (!isValidMonthKey(month) || month > currentMonthKey()) throw new AppError('Oy noto‘g‘ri', 400);
  if (!mongoose.isValidObjectId(groupId)) throw new AppError('Guruh topilmadi', 404);
  const group = await Group.findOne({ _id: groupId, 'members.student': req.user._id }).lean();
  if (!group) throw new AppError('Guruh topilmadi', 404);
  const member = group.members.find((m) => String(m.student) === String(req.user._id));
  if (firstBillableMonth(group, member) > month) throw new AppError('Bu oy uchun to‘lov yo‘q', 400);

  const debt = (group.price || 0) - (await paidFor(req.user._id, group._id, month));
  if (debt <= 0) throw new AppError('Bu oy to‘langan', 400);

  // Eski tugallanmagan urinishlarni bekor qilamiz (Payme'da tranzaksiya ochilmaganlarini)
  await Payment.updateMany(
    { student: req.user._id, group: group._id, month, status: 'pending', providerTransId: null },
    { status: 'cancelled' }
  );
  const payment = await Payment.create({ student: req.user._id, group: group._id, month, amount: debt, method: provider, status: 'pending' });

  const configured = provider === 'payme' ? paymeConfigured() : clickConfigured();
  if (!configured) {
    // Kalitlar hali yo'q: development'da to'lovni darhol "to'langan" qilamiz (sinash uchun)
    if (process.env.NODE_ENV === 'production') {
      payment.status = 'failed';
      await payment.save();
      throw new AppError('Online to‘lov hozircha sozlanmagan', 503);
    }
    payment.note = 'TEST rejim';
    await markPaid(payment);
    return res.status(200).json({ success: true, url: returnUrl(), test: true });
  }

  let url;
  if (provider === 'payme') {
    const base = process.env.PAYME_TEST === 'true' ? 'https://checkout.test.paycom.uz' : 'https://checkout.paycom.uz';
    const params = `m=${process.env.PAYME_MERCHANT_ID};ac.order_id=${payment._id};a=${debt * 100};c=${returnUrl()}`;
    url = `${base}/${Buffer.from(params).toString('base64')}`;
  } else {
    const q = new URLSearchParams({
      service_id: process.env.CLICK_SERVICE_ID,
      merchant_id: process.env.CLICK_MERCHANT_ID,
      amount: String(debt),
      transaction_param: String(payment._id),
      return_url: returnUrl(),
    });
    url = `https://my.click.uz/services/pay?${q}`;
  }
  res.status(200).json({ success: true, url });
});

// ================= Payme Merchant API (JSON-RPC) =================
const PAYME_TIMEOUT = 12 * 60 * 60 * 1000;
const paymeError = (code, msg, data) => ({ code, message: { uz: msg, ru: msg, en: msg }, ...(data && { data }) });

const paymeTx = (p) => ({
  create_time: p.payme.createTime || 0,
  perform_time: p.payme.performTime || 0,
  cancel_time: p.payme.cancelTime || 0,
  transaction: String(p._id),
  state: p.payme.state,
  reason: p.payme.reason ?? null,
});

const findOrder = async (account) => {
  const id = account?.order_id;
  if (!mongoose.isValidObjectId(id)) return null;
  return Payment.findOne({ _id: id, method: 'payme' });
};

const paymeMethods = {
  async CheckPerformTransaction({ amount, account }) {
    const p = await findOrder(account);
    if (!p || p.status !== 'pending') return { error: paymeError(-31050, 'Buyurtma topilmadi', 'order_id') };
    if (p.amount * 100 !== Number(amount)) return { error: paymeError(-31001, 'Summa noto‘g‘ri') };
    return { result: { allow: true } };
  },

  async CreateTransaction({ id, time, amount, account }) {
    let p = await Payment.findOne({ providerTransId: id });
    if (p) {
      if (p.payme.state !== 1) return { error: paymeError(-31008, 'Tranzaksiya bajarib bo‘lmaydi') };
      if (Date.now() - p.payme.createTime > PAYME_TIMEOUT) {
        Object.assign(p.payme, { state: -1, reason: 4, cancelTime: Date.now() });
        p.status = 'cancelled';
        await p.save();
        return { error: paymeError(-31008, 'Vaqt tugadi') };
      }
      return { result: { create_time: p.payme.createTime, transaction: String(p._id), state: 1 } };
    }
    const check = await paymeMethods.CheckPerformTransaction({ amount, account });
    if (check.error) return check;
    p = await findOrder(account);
    if (p.providerTransId && p.providerTransId !== id) return { error: paymeError(-31050, 'Buyurtma band', 'order_id') };
    p.providerTransId = id;
    p.payme.state = 1;
    p.payme.createTime = Number(time) || Date.now();
    await p.save();
    return { result: { create_time: p.payme.createTime, transaction: String(p._id), state: 1 } };
  },

  async PerformTransaction({ id }) {
    const p = await Payment.findOne({ providerTransId: id });
    if (!p) return { error: paymeError(-31003, 'Tranzaksiya topilmadi') };
    if (p.payme.state === 1) {
      if (Date.now() - p.payme.createTime > PAYME_TIMEOUT) {
        Object.assign(p.payme, { state: -1, reason: 4, cancelTime: Date.now() });
        p.status = 'cancelled';
        await p.save();
        return { error: paymeError(-31008, 'Vaqt tugadi') };
      }
      p.payme.state = 2;
      p.payme.performTime = Date.now();
      await markPaid(p);
    } else if (p.payme.state !== 2) {
      return { error: paymeError(-31008, 'Tranzaksiya bekor qilingan') };
    }
    return { result: { transaction: String(p._id), perform_time: p.payme.performTime, state: 2 } };
  },

  async CancelTransaction({ id, reason }) {
    const p = await Payment.findOne({ providerTransId: id });
    if (!p) return { error: paymeError(-31003, 'Tranzaksiya topilmadi') };
    if (p.payme.state === 1 || p.payme.state === 2) {
      p.payme.state = p.payme.state === 1 ? -1 : -2;
      p.payme.reason = reason ?? null;
      p.payme.cancelTime = Date.now();
      p.status = 'cancelled';
      await p.save();
    }
    return { result: { transaction: String(p._id), cancel_time: p.payme.cancelTime, state: p.payme.state } };
  },

  async CheckTransaction({ id }) {
    const p = await Payment.findOne({ providerTransId: id });
    if (!p) return { error: paymeError(-31003, 'Tranzaksiya topilmadi') };
    return { result: paymeTx(p) };
  },

  async GetStatement({ from, to }) {
    const list = await Payment.find({ method: 'payme', 'payme.createTime': { $gte: Number(from), $lte: Number(to) } }).lean();
    return {
      result: {
        transactions: list.map((p) => ({
          id: p.providerTransId,
          time: p.payme.createTime,
          amount: p.amount * 100,
          account: { order_id: String(p._id) },
          ...paymeTx(p),
        })),
      },
    };
  },
};

exports.payme = async (req, res) => {
  const { method, params, id } = req.body || {};
  const auth = req.headers.authorization || '';
  const expected = `Basic ${Buffer.from(`Paycom:${process.env.PAYME_KEY || ''}`).toString('base64')}`;
  if (!process.env.PAYME_KEY || auth !== expected) {
    return res.json({ id, error: paymeError(-32504, 'Ruxsat yo‘q') });
  }
  const handler = paymeMethods[method];
  if (!handler) return res.json({ id, error: paymeError(-32601, 'Metod topilmadi') });
  try {
    const out = await handler(params || {});
    return res.json({ id, ...out });
  } catch (e) {
    console.error('Payme xato:', e);
    return res.json({ id, error: paymeError(-32400, 'Ichki xato') });
  }
};

// ================= Click SHOP API =================
const clickSign = (b, withPrepare) =>
  crypto
    .createHash('md5')
    .update(
      `${b.click_trans_id}${b.service_id}${process.env.CLICK_SECRET_KEY}${b.merchant_trans_id}${withPrepare ? b.merchant_prepare_id : ''}${b.amount}${b.action}${b.sign_time}`
    )
    .digest('hex');

const clickReply = (res, b, error, note, extra = {}) =>
  res.json({ click_trans_id: b.click_trans_id, merchant_trans_id: b.merchant_trans_id, error, error_note: note, ...extra });

exports.clickPrepare = async (req, res) => {
  const b = req.body || {};
  try {
    if (!process.env.CLICK_SECRET_KEY || clickSign(b, false) !== b.sign_string) return clickReply(res, b, -1, 'SIGN CHECK FAILED');
    if (String(b.action) !== '0') return clickReply(res, b, -3, 'Action not found');
    if (!mongoose.isValidObjectId(b.merchant_trans_id)) return clickReply(res, b, -5, 'Order not found');
    const p = await Payment.findOne({ _id: b.merchant_trans_id, method: 'click' });
    if (!p) return clickReply(res, b, -5, 'Order not found');
    if (p.status === 'paid') return clickReply(res, b, -4, 'Already paid');
    if (p.status !== 'pending') return clickReply(res, b, -9, 'Transaction cancelled');
    if (Math.abs(Number(b.amount) - p.amount) > 0.01) return clickReply(res, b, -2, 'Incorrect parameter amount');
    p.providerTransId = String(b.click_trans_id);
    p.clickPrepareId = p.clickPrepareId || Date.now() % 1e9;
    await p.save();
    return clickReply(res, b, 0, 'Success', { merchant_prepare_id: p.clickPrepareId });
  } catch (e) {
    console.error('Click prepare xato:', e);
    return clickReply(res, b, -8, 'Error in request');
  }
};

exports.clickComplete = async (req, res) => {
  const b = req.body || {};
  try {
    if (!process.env.CLICK_SECRET_KEY || clickSign(b, true) !== b.sign_string) return clickReply(res, b, -1, 'SIGN CHECK FAILED');
    if (String(b.action) !== '1') return clickReply(res, b, -3, 'Action not found');
    if (!mongoose.isValidObjectId(b.merchant_trans_id)) return clickReply(res, b, -5, 'Order not found');
    const p = await Payment.findOne({ _id: b.merchant_trans_id, method: 'click' });
    if (!p) return clickReply(res, b, -5, 'Order not found');
    if (Number(b.merchant_prepare_id) !== p.clickPrepareId) return clickReply(res, b, -6, 'Transaction not found');
    if (p.status === 'paid') return clickReply(res, b, -4, 'Already paid');
    if (p.status !== 'pending') return clickReply(res, b, -9, 'Transaction cancelled');
    if (Math.abs(Number(b.amount) - p.amount) > 0.01) return clickReply(res, b, -2, 'Incorrect parameter amount');
    if (Number(b.error) < 0) {
      p.status = 'cancelled';
      await p.save();
      return clickReply(res, b, -9, 'Transaction cancelled');
    }
    await markPaid(p);
    return clickReply(res, b, 0, 'Success', { merchant_confirm_id: p.clickPrepareId });
  } catch (e) {
    console.error('Click complete xato:', e);
    return clickReply(res, b, -8, 'Error in request');
  }
};

