const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProduct',
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    // Mahsulot o'chirilsa ham buyurtmada nomi qolsin
    productName: {
      type: String,
      default: '',
    },
    // pending = admin ko'rib chiqmoqda, completed = berildi, rejected = rad etildi (coin qaytarildi)
    status: {
      type: String,
      enum: ['pending', 'completed', 'rejected', 'cancelled'],
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

purchaseSchema.index({ user: 1 });
purchaseSchema.index({ product: 1 });
purchaseSchema.index({ status: 1 });
purchaseSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);
