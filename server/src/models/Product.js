import mongoose from 'mongoose';
import { calculateProductEcoScore } from '../services/ecoScoreService.js';

const sustainabilitySchema = new mongoose.Schema(
  {
    recycledContentPercent: { type: Number, default: 0, min: 0, max: 100 },
    reusable: { type: Boolean, default: false },
    biodegradable: { type: Boolean, default: false },
    plasticFreePackaging: { type: Boolean, default: false },
    certifications: { type: [String], default: [] },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'Drinkware',
        'Tech & Desk',
        'Eco Stationery',
        'Gourmet & Wellness',
        'Bags & Apparel',
        'Festive & Decor',
      ],
    },
    price: { type: Number, required: true, min: 1 },
    gstRate: { type: Number, required: true, enum: [0, 5, 12, 18, 28], default: 18 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minOrderQty: { type: Number, required: true, min: 1, default: 10 },
    image: { type: String, required: true, trim: true },
    occasions: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
    },
    isCustomizable: { type: Boolean, default: false },
    sustainability: { type: sustainabilitySchema, default: () => ({}) },
    ecoScore: { type: Number, default: 0, min: 0, max: 100 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.pre('save', function updateEcoScore(next) {
  const { score } = calculateProductEcoScore(this.sustainability);
  this.ecoScore = score;
  next();
});

productSchema.index({ name: 'text', description: 'text', tags: 'text' });

export const Product = mongoose.model('Product', productSchema);
