const ShopProduct = require('../models/ShopProduct');
const Purchase = require('../models/Purchase');
const User = require('../models/User');
const CoinTransaction = require('../models/CoinTransaction');
const AppError = require('../utils/AppError');
const { statusOfId } = require('./personalBillingService');

const PRODUCT_FIELDS = ['name', 'description', 'price', 'image', 'category', 'stock', 'isActive'];

const pick = (data) =>
  PRODUCT_FIELDS.reduce((acc, k) => {
    if (data[k] !== undefined) acc[k] = data[k];
    return acc;
  }, {});

const validateImage = (image) => {
  if (!image) return;
  const ok = /^https?:\/\//.test(image) || /^data:image\/(png|jpe?g|webp|gif);base64,/.test(image);
  if (!ok) throw new AppError("Rasm formati noto'g'ri", 400);
};

const shopService = {
  // O'quvchilar uchun faqat faol mahsulotlar; admin uchun hammasi
  async getAll({ includeInactive = false } = {}) {
    const query = includeInactive ? {} : { isActive: true };
    const products = await ShopProduct.find(query).sort({ createdAt: -1 });
    return { products, total: products.length };
  },

  async create(data) {
    const fields = pick(data);
    validateImage(fields.image);
    return ShopProduct.create(fields);
  },

  async update(id, data) {
    const fields = pick(data);
    validateImage(fields.image);
    const product = await ShopProduct.findByIdAndUpdate(id, fields, { new: true, runValidators: true });
    if (!product) throw new AppError('Mahsulot topilmadi', 404);
    return product;
  },

  // +1 / -1 tugmalari uchun
  async adjustStock(id, delta) {
    const step = Number(delta);
    if (!Number.isInteger(step) || step === 0) throw new AppError("Noto'g'ri qiymat", 400);
    const filter = { _id: id };
    if (step < 0) filter.stock = { $gte: -step };
    const product = await ShopProduct.findOneAndUpdate(filter, { $inc: { stock: step } }, { new: true });
    if (!product) throw new AppError('Soni 0 dan kam bo‘lishi mumkin emas', 400);
    return product;
  },

  async delete(id) {
    const product = await ShopProduct.findByIdAndDelete(id);
    if (!product) throw new AppError('Mahsulot topilmadi', 404);
    return product;
  },

  // O'quvchi sotib oladi: coin darhol yechiladi (band qilinadi), buyurtma adminga "pending" bo'lib boradi.
  async purchase(userId, productId) {
    // Oylik to'lov muddatidan 2 kun o'tib ketgan bo'lsa — do'kon yopiq
    const billing = await statusOfId(userId);
    if (billing.shopBlocked) throw new AppError('Do‘kon yopiq: oylik to‘lovni amalga oshiring', 403);

    const product = await ShopProduct.findOneAndUpdate(
      { _id: productId, isActive: true, stock: { $gt: 0 } },
      { $inc: { stock: -1 } },
      { new: true }
    );
    if (!product) throw new AppError('Mahsulot qolmagan yoki sotuvda emas', 400);

    const user = await User.findOneAndUpdate(
      { _id: userId, coinBalance: { $gte: product.price } },
      { $inc: { coinBalance: -product.price } },
      { new: true }
    );
    if (!user) {
      await ShopProduct.updateOne({ _id: productId }, { $inc: { stock: 1 } });
      throw new AppError('Coin yetarli emas', 400);
    }

    const purchase = await Purchase.create({
      user: userId,
      product: product._id,
      productName: product.name,
      price: product.price,
      status: 'pending',
    });
    await CoinTransaction.create({
      user: userId,
      type: 'spend',
      amount: product.price,
      description: `Do'kon: ${product.name}`,
      reference: purchase._id,
      referenceModel: 'Purchase',
      balanceAfter: user.coinBalance,
    });
    return { purchase, coinBalance: user.coinBalance };
  },

  async getPurchases(userId, { limit = 30 } = {}) {
    const purchases = await Purchase.find({ user: userId })
      .populate('product', 'name price image')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 30, 100));
    return { purchases };
  },

  // ---- Admin: buyurtmalar ----
  async listOrders({ status, limit = 50 } = {}) {
    const query = {};
    if (['pending', 'completed', 'rejected'].includes(status)) query.status = status;
    const [orders, pendingCount] = await Promise.all([
      Purchase.find(query)
        .populate('user', 'name email login direction coinBalance premiumUntil')
        .populate('product', 'name image price')
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 })
        .limit(Math.min(Number(limit) || 50, 200)),
      Purchase.countDocuments({ status: 'pending' }),
    ]);
    // Premium o'quvchilarning kutilayotgan buyurtmalari birinchi navbatda
    const now = new Date();
    const first = (o) => (o.status === 'pending' && o.user?.premiumUntil && o.user.premiumUntil > now ? 1 : 0);
    orders.sort((a, b) => first(b) - first(a));
    return { orders, pendingCount };
  },

  async approve(orderId, adminId) {
    const order = await Purchase.findOneAndUpdate(
      { _id: orderId, status: 'pending' },
      { $set: { status: 'completed', reviewedBy: adminId, reviewedAt: new Date() } },
      { new: true }
    );
    if (!order) throw new AppError("Buyurtma topilmadi yoki allaqachon ko'rib chiqilgan", 400);
    return order;
  },

  // Rad etilsa coin o'quvchiga qaytariladi, mahsulot soni tiklanadi
  async reject(orderId, adminId, note = '') {
    const order = await Purchase.findOneAndUpdate(
      { _id: orderId, status: 'pending' },
      { $set: { status: 'rejected', reviewedBy: adminId, reviewedAt: new Date(), note: String(note).slice(0, 300) } },
      { new: true }
    );
    if (!order) throw new AppError("Buyurtma topilmadi yoki allaqachon ko'rib chiqilgan", 400);

    const user = await User.findByIdAndUpdate(order.user, { $inc: { coinBalance: order.price } }, { new: true });
    await ShopProduct.updateOne({ _id: order.product }, { $inc: { stock: 1 } });
    if (user) {
      await CoinTransaction.create({
        user: order.user,
        type: 'earn',
        amount: order.price,
        description: `Qaytarildi: ${order.productName || 'buyurtma'} rad etildi`,
        reference: order._id,
        referenceModel: 'Purchase',
        givenBy: adminId,
        balanceAfter: user.coinBalance,
      });
    }
    return order;
  },
};

module.exports = shopService;
