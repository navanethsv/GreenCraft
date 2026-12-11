import mongoose from 'mongoose';

const hamperItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: { type: Number, required: true, min: 1, max: 50, default: 1 },
  },
  { _id: false }
);

const hamperSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isTemplate: { type: Boolean, default: false, index: true },
    templateKey: { type: String, unique: true, sparse: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, default: '', maxlength: 500 },
    occasion: { type: String, trim: true, default: 'Corporate Gifting' },
    items: { type: [hamperItemSchema], default: [] },
    packaging: {
      optionId: { type: String, default: 'kraft-eco-box' },
      name: { type: String, default: 'Signature Deep-Green Kraft Gift Box' },
      pricePerHamper: { type: Number, default: 75, min: 0 },
    },
    greetingCardMessage: { type: String, trim: true, default: '', maxlength: 500 },
    logoUrl: { type: String, trim: true, default: '' },
    source: {
      type: String,
      enum: ['manual', 'template', 'ai-gemini', 'ai-rule-based'],
      default: 'manual',
    },
  },
  { timestamps: true }
);

export const Hamper = mongoose.model('Hamper', hamperSchema);
