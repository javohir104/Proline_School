const mongoose = require('mongoose');

const shopProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Mahsulot nomi majburiy'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    price: {
      type: Number,
      required: [true, 'Narx majburiy'],
      min: 0,
    },
    // Rasm: URL yoki base64 data URL (admin paneldan yuklanadi, ~1MB gacha)
    image: {
      type: String,
      default: null,
      maxlength: 1500000,
    },
    category: {
      type: String,
      trim: true,
      default: 'general',
    },
    stock: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

shopProductSchema.index({ category: 1 });
shopProductSchema.index({ isActive: 1 });
shopProductSchema.index({ price: 1 });

module.exports = mongoose.model('ShopProduct', shopProductSchema);
