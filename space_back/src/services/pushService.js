const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

let ready = false;
const init = () => {
  if (ready) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  const subject = process.env.VAPID_SUBJECT || (process.env.ADMIN_EMAIL ? `mailto:${process.env.ADMIN_EMAIL}` : 'mailto:admin@proline.local');
  webpush.setVapidDetails(subject, pub, priv);
  ready = true;
  return true;
};

const publicKey = () => process.env.VAPID_PUBLIC_KEY || null;

const subscribe = async (userId, sub) => {
  const endpoint = String(sub?.endpoint || '');
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (!/^https:\/\//.test(endpoint) || !p256dh || !auth) return null;
  return PushSubscription.findOneAndUpdate(
    { endpoint },
    { user: userId, endpoint, keys: { p256dh: String(p256dh), auth: String(auth) } },
    { upsert: true, new: true }
  );
};

const unsubscribe = (userId, endpoint) => PushSubscription.deleteOne({ user: userId, endpoint: String(endpoint || '') });

// payload: { title, body, url, tag }. Nechta qurilmaga yetib borganini qaytaradi.
const sendToUser = async (userId, payload) => {
  if (!init()) return 0;
  const subs = await PushSubscription.find({ user: userId }).lean();
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 24 * 60 * 60 });
        sent += 1;
      } catch (e) {
        // Obuna eskirgan / bekor qilingan
        if (e.statusCode === 404 || e.statusCode === 410) await PushSubscription.deleteOne({ _id: s._id });
        else console.warn('Push yuborilmadi:', e.statusCode || e.message);
      }
    })
  );
  return sent;
};

module.exports = { publicKey, subscribe, unsubscribe, sendToUser };
