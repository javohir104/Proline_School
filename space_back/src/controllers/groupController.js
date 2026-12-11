const mongoose = require('mongoose');
const Group = require('../models/Group');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const CoinTransaction = require('../models/CoinTransaction');
const { isPremium, ATTENDANCE_COINS } = require('../services/premiumService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { DIRECTIONS } = require('../config/directions');
const { addToGroup } = require('../services/studentAccountService');
const { budgetsOf } = require('../services/coinGrantService');
const { todayKey, nowTime, currentMonthKey, isValidMonthKey, isValidDateKey, isLessonDate, attendanceWindow } = require('../utils/schedule');

const STUDENT_FIELDS = 'name email login phone avatar direction premiumUntil premiumFrame';

const pickGroupData = async (body) => {
  const data = {};
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.direction !== undefined) {
    if (!DIRECTIONS.includes(body.direction)) throw new AppError('Fanni tanlang', 400);
    data.direction = body.direction;
  }
  if (body.teacher !== undefined) {
    if (body.teacher) {
      const t = await User.findOne({ _id: body.teacher, role: 'teacher' }).select('_id direction');
      if (!t) throw new AppError('Ustoz topilmadi', 400);
      data.teacher = t._id;
      data._teacherDirection = t.direction;
    } else data.teacher = null;
  }
  if (body.schedule !== undefined) {
    const { days, startTime, endTime } = body.schedule || {};
    const cleanDays = [...new Set((days || []).map(Number))].filter((d) => d >= 1 && d <= 7).sort();
    if (!cleanDays.length) throw new AppError('Dars kunlarini tanlang', 400);
    if (!startTime || !endTime || endTime <= startTime) throw new AppError('Dars vaqtini to‘g‘ri kiriting', 400);
    data.schedule = { days: cleanDays, startTime, endTime };
  }
  if (body.price !== undefined) data.price = Math.max(0, Number(body.price) || 0);
  if (body.room !== undefined) data.room = String(body.room || '').trim();
  if (body.startDate !== undefined && body.startDate) data.startDate = new Date(body.startDate);
  return data;
};

// Ustoz faqat o'z fanidagi guruhga biriktiriladi
const checkTeacherSubject = (data, direction) => {
  const td = data._teacherDirection;
  delete data._teacherDirection;
  if (td && td !== direction) throw new AppError('Bu ustoz boshqa fandan dars beradi — guruh faniga mos ustozni tanlang', 400);
};

const toClient = (g) => {
  const obj = g.toObject ? g.toObject() : g;
  const { members = [], ...rest } = obj;
  return { ...rest, studentsCount: members.length };
};

// Guruhlar ro'yxatiga joriy 2 haftalik coin qoldig'ini qo'shadi
const withBudgets = async (groups) => {
  const budgets = await budgetsOf(groups.map((g) => g._id));
  return groups.map((g) => ({ ...toClient(g), coinBudget: budgets[String(g._id)] }));
};

// ---------- Admin ----------
exports.list = asyncHandler(async (req, res) => {
  const query = {};
  if (DIRECTIONS.includes(req.query.direction)) query.direction = req.query.direction;
  const groups = await Group.find(query).populate('teacher', 'name').sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, groups: await withBudgets(groups) });
});

exports.get = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id).populate('teacher', 'name').populate('members.student', STUDENT_FIELDS).lean();
  if (!group) throw new AppError('Guruh topilmadi', 404);
  const students = group.members.filter((m) => m.student).map((m) => ({ ...m.student, joinedAt: m.joinedAt }));
  const { members, ...rest } = group;
  res.status(200).json({ success: true, group: { ...rest, students, studentsCount: students.length } });
});

exports.create = asyncHandler(async (req, res) => {
  const data = await pickGroupData(req.body);
  if (!data.name) throw new AppError('Guruh nomi majburiy', 400);
  if (!data.direction) throw new AppError('Fanni tanlang', 400);
  if (!data.schedule) throw new AppError('Dars kunlarini tanlang', 400);
  checkTeacherSubject(data, data.direction);
  const group = await Group.create(data);
  res.status(201).json({ success: true, group: toClient(group) });
});

exports.update = asyncHandler(async (req, res) => {
  const data = await pickGroupData(req.body);
  const current = await Group.findById(req.params.id).select('direction teacher').populate('teacher', 'direction');
  if (!current) throw new AppError('Guruh topilmadi', 404);
  const direction = data.direction || current.direction;
  if (!data.teacher && data.teacher !== null && current.teacher) data._teacherDirection = current.teacher.direction;
  checkTeacherSubject(data, direction);
  const group = await Group.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!group) throw new AppError('Guruh topilmadi', 404);
  res.status(200).json({ success: true, group: toClient(group) });
});

exports.remove = asyncHandler(async (req, res) => {
  const group = await Group.findByIdAndDelete(req.params.id);
  if (!group) throw new AppError('Guruh topilmadi', 404);
  await Attendance.deleteMany({ group: group._id });
  res.status(200).json({ success: true });
});

exports.addStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.body;
  if (!mongoose.isValidObjectId(studentId)) throw new AppError('O‘quvchi topilmadi', 404);
  await addToGroup(req.params.id, studentId);
  res.status(200).json({ success: true });
});

exports.removeStudent = asyncHandler(async (req, res) => {
  const group = await Group.findByIdAndUpdate(req.params.id, { $pull: { members: { student: req.params.studentId } } }, { new: true });
  if (!group) throw new AppError('Guruh topilmadi', 404);
  res.status(200).json({ success: true });
});

// ---------- Davomat (ustoz va admin) ----------
const loadGroupFor = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Guruh topilmadi', 404);
  const group = await Group.findById(req.params.id).populate('teacher', 'name').populate('members.student', STUDENT_FIELDS);
  if (!group) throw new AppError('Guruh topilmadi', 404);
  if (req.user.role !== 'admin' && String(group.teacher?._id) !== String(req.user._id)) {
    throw new AppError('Bu guruh sizga biriktirilmagan', 403);
  }
  return group;
};

exports.teacherGroups = asyncHandler(async (req, res) => {
  const query = req.user.role === 'admin' && req.query.all === 'true' ? {} : { teacher: req.user._id };
  const groups = await Group.find(query).populate('teacher', 'name').sort({ 'schedule.startTime': 1 }).lean();
  res.status(200).json({ success: true, groups: await withBudgets(groups) });
});

exports.getAttendance = asyncHandler(async (req, res) => {
  const group = await loadGroupFor(req);
  const month = isValidMonthKey(req.query.month) ? req.query.month : currentMonthKey();
  const records = await Attendance.find({ group: group._id, date: { $regex: `^${month}-` }, status: { $in: ['present', 'absent'] } }).select('student date status coinAwarded').lean();
  const students = group.members.filter((m) => m.student).map((m) => m.student.toObject());
  students.sort((a, b) => a.name.localeCompare(b.name));
  const { members, ...g } = group.toObject();
  res.status(200).json({ success: true, group: g, students, records, today: todayKey(), window: attendanceWindow(group.schedule) });
});

// { date, records: [{ student, status: 'present' | 'absent' | null }] }
exports.markAttendance = asyncHandler(async (req, res) => {
  const group = await loadGroupFor(req);
  const { date, records } = req.body;
  if (!isValidDateKey(date)) throw new AppError('Sana noto‘g‘ri', 400);
  if (date > todayKey()) throw new AppError('Kelajakdagi dars uchun davomat qilib bo‘lmaydi', 400);
  if (!isLessonDate(group.schedule, date)) throw new AppError('Bu kun guruhning dars kuni emas', 400);
  // Davomat faqat dars vaqtida (admin belgilagan soatlar ichida) qilinadi
  const win = attendanceWindow(group.schedule);
  if (date !== win.today || !win.open) {
    throw new AppError(`Davomat faqat dars vaqtida qilinadi (${group.schedule.startTime}–${group.schedule.endTime})`, 400);
  }
  if (!Array.isArray(records) || !records.length || records.length > 200) throw new AppError('Ma’lumot yo‘q', 400);

  const memberIds = new Set(group.members.map((m) => String(m.student?._id || m.student)));
  const ops = [];
  for (const r of records) {
    const sid = String(r.student);
    if (!memberIds.has(sid)) continue;
    if (r.status === 'present' || r.status === 'absent') {
      ops.push({
        updateOne: {
          filter: { group: group._id, student: sid, date },
          update: { $set: { status: r.status, markedBy: req.user._id } },
          upsert: true,
        },
      });
    } else {
      // Belgi olib tashlanadi; coin berilgan bo'lsa yozuv saqlanadi (coin qayta berilmasligi uchun)
      ops.push({ deleteOne: { filter: { group: group._id, student: sid, date, coinAwarded: { $in: [0, null] } } } });
      ops.push({ updateOne: { filter: { group: group._id, student: sid, date, coinAwarded: { $gt: 0 } }, update: { $unset: { status: '' } } } });
    }
  }
  if (ops.length) await Attendance.bulkWrite(ops);
  const coins = await awardAttendanceCoins(group, date);
  res.status(200).json({ success: true, saved: ops.length, coins });
});

// Darsga kelgan o'quvchiga coin: oddiy 1, Premium 2. Har bir dars uchun faqat bir marta.
// Bu coin ustozning 2 haftalik limitidan olinmaydi (tizim beradi).
const awardAttendanceCoins = async (group, date) => {
  const fresh = await Attendance.find({ group: group._id, date, status: 'present', coinAwarded: { $in: [0, null] } }).select('_id student');
  const awarded = [];
  for (const rec of fresh) {
    const student = await User.findOne({ _id: rec.student, role: 'user' }).select('premiumUntil');
    if (!student) continue;
    const premium = isPremium(student);
    const amount = premium ? ATTENDANCE_COINS.premium : ATTENDANCE_COINS.normal;
    // Atomik "band qilish" — parallel so'rovda ikki marta berilmaydi
    const claimed = await Attendance.findOneAndUpdate({ _id: rec._id, coinAwarded: { $in: [0, null] } }, { $set: { coinAwarded: amount } });
    if (!claimed) continue;
    const user = await User.findByIdAndUpdate(rec.student, { $inc: { coinBalance: amount } }, { new: true }).select('coinBalance');
    await CoinTransaction.create({
      user: rec.student,
      type: 'earn',
      amount,
      description: `Darsga keldi: ${group.name}${premium ? ' (Premium)' : ''}`,
      reference: rec._id,
      referenceModel: 'Attendance',
      balanceAfter: user.coinBalance,
    });
    awarded.push({ student: rec.student, amount });
  }
  return awarded;
};

// ---------- O'quvchi ----------
exports.myGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({ 'members.student': req.user._id }).populate('teacher', 'name').lean();
  res.status(200).json({ success: true, groups: groups.map(toClient) });
});

exports.myAttendance = asyncHandler(async (req, res) => {
  const month = isValidMonthKey(req.query.month) ? req.query.month : currentMonthKey();
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Guruh topilmadi', 404);
  const inGroup = await Group.exists({ _id: req.params.id, 'members.student': req.user._id });
  if (!inGroup) throw new AppError('Guruh topilmadi', 404);
  const records = await Attendance.find({ group: req.params.id, student: req.user._id, date: { $regex: `^${month}-` }, status: { $in: ['present', 'absent'] } })
    .select('date status')
    .lean();
  res.status(200).json({ success: true, records });
});


// Admin: tanlangan kundagi barcha guruhlar davomati (ustozlar qilgan yo'qlama)
// GET /admin/attendance-overview?date=YYYY-MM-DD
exports.attendanceOverview = asyncHandler(async (req, res) => {
  const today = todayKey();
  const date = isValidDateKey(req.query.date) ? req.query.date : today;
  const groups = await Group.find({ isActive: { $ne: false } })
    .populate('teacher', 'name avatar')
    .populate('members.student', 'name avatar')
    .lean();
  // Ustozga 3-4 ta guruh biriktirilgan bo'lishi mumkin: hammasini qaytaramiz, dars bo'lmagan kun 'off'
  const lessonIds = groups.filter((g) => isLessonDate(g.schedule, date)).map((g) => g._id);
  const ids = lessonIds;
  const records = await Attendance.find({ group: { $in: ids }, date, status: { $in: ['present', 'absent'] } })
    .populate('markedBy', 'name')
    .select('group student status markedBy updatedAt')
    .lean();

  const byGroup = new Map();
  for (const r of records) {
    const k = String(r.group);
    if (!byGroup.has(k)) byGroup.set(k, []);
    byGroup.get(k).push(r);
  }

  const now = nowTime();
  const rows = groups.map((g) => {
    const students = g.members.filter((m) => m.student).map((m) => m.student);
    const recs = byGroup.get(String(g._id)) || [];
    const statusOf = new Map(recs.map((r) => [String(r.student), r.status]));
    const present = students.filter((s) => statusOf.get(String(s._id)) === 'present');
    const absent = students.filter((s) => statusOf.get(String(s._id)) === 'absent');
    const last = recs.reduce((a, r) => (!a || r.updatedAt > a.updatedAt ? r : a), null);
    let state;
    if (!isLessonDate(g.schedule, date)) state = 'off';
    else if (recs.length) state = 'marked';
    else if (date < today || (date === today && now >= g.schedule.endTime)) state = 'missed';
    else if (date === today && now >= g.schedule.startTime) state = 'live';
    else state = 'upcoming';
    return {
      _id: g._id,
      name: g.name,
      direction: g.direction,
      room: g.room,
      schedule: g.schedule,
      teacher: g.teacher,
      total: students.length,
      present: present.length,
      absent: absent.length,
      unmarked: students.length - present.length - absent.length,
      absentStudents: absent.map((s) => ({ _id: s._id, name: s.name, avatar: s.avatar })),
      students: students
        .map((s) => ({ _id: s._id, name: s.name, avatar: s.avatar, status: statusOf.get(String(s._id)) || null }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      markedBy: last?.markedBy || null,
      markedAt: last?.updatedAt || null,
      state,
    };
  });
  rows.sort((a, b) => a.schedule.startTime.localeCompare(b.schedule.startTime));

  const summary = rows.reduce(
    (s, r) => {
      if (r.state === 'off') return s;
      s.groups += 1;
      s.students += r.total;
      s.present += r.present;
      s.absent += r.absent;
      s[r.state] += 1;
      return s;
    },
    { groups: 0, students: 0, present: 0, absent: 0, marked: 0, missed: 0, live: 0, upcoming: 0 }
  );

  res.status(200).json({ success: true, date, today, now, summary, groups: rows });
});
