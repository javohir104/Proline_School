const mongoose = require('mongoose');

const RETRY_MS = 10000;

const explain = (message = '') => {
  if (!process.env.MONGODB_URI) {
    return ".env faylida MONGODB_URI yozilmagan.";
  }
  if (/whitelist|IP address|Could not connect to any servers|ReplicaSetNoPrimary/i.test(message)) {
    return [
      "Kompyuteringiz IP manzili MongoDB Atlas ruxsat ro'yxatida yo'q.",
      "   Atlas -> Security -> Network Access -> 'Add IP Address' -> 'Add Current IP Address' -> Confirm.",
    ].join('\n');
  }
  if (/auth|password/i.test(message)) {
    return ".env dagi MONGODB_URI login yoki paroli noto'g'ri.";
  }
  return null;
};

const isDbConnected = () => mongoose.connection.readyState === 1;

let lastError = null;
let listenersAttached = false;

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  mongoose.connection.on('disconnected', () => console.warn('MongoDB ulanishi uzildi'));
  mongoose.connection.on('reconnected', () => console.log('MongoDB qayta ulandi'));
};

// retry: true  -> server qulamaydi, har 10 soniyada qayta urinadi (server uchun)
// retry: false -> ulanmasa jarayon tugaydi (seed skriptlari uchun)
const connectDB = async ({ retry = false } = {}) => {
  attachListeners();
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 2,
    });
    lastError = null;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    try {
      await require('../services/bootstrap').ensureAdmin();
      await require('../services/bootstrap').cleanGroupMembers().catch((e) => console.warn('Guruh a’zolarini tozalab bo‘lmadi:', e.message));
    } catch (e) {
      console.error('Admin akkauntini tayyorlashda xato:', e.message);
    }
  } catch (error) {
    lastError = error.message;
    console.error("\nMongoDB bazaga ulanib bo'lmadi:", error.message);
    const hint = explain(error.message);
    if (hint) console.error(`Sabab: ${hint}`);
    if (!retry) process.exit(1);
    console.error(`${RETRY_MS / 1000} soniyadan keyin qayta urinib ko'raman (server ishlashda davom etadi)...\n`);
    setTimeout(() => connectDB({ retry: true }), RETRY_MS);
  }
};

const getDbError = () => lastError;

module.exports = { connectDB, isDbConnected, getDbError, explain };
