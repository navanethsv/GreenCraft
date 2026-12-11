import mongoose from 'mongoose';

const snapshotItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    image: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    gstRate: { type: Number, required: true, min: 0 },
    quantityPerHamper: { type: Number, required: true, min: 1 },
    totalUnits: { type: Number, required: true, min: 1 },
    lineTaxableAmount: { type: Number, required: true, min: 0 },
    lineGstAmount: { type: Number, required: true, min: 0 },
    ecoScore: { type: Number, default: 0 },
  },
  { _id: false }
);

const gstRateSummarySchema = new mongoose.Schema(
  {
    rate: { type: Number, required: true },
    taxableAmount: { type: Number, required: true },
    gstAmount: { type: Number, required: true },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true, index: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hamper: { type: mongoose.Schema.Types.ObjectId, ref: 'Hamper', default: null },
    hamperName: { type: String, default: 'Custom Corporate Hamper' },
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    gstin: { type: String, trim: true, uppercase: true, default: '' },
    quantity: { type: Number, required: true, min: 1 },

    itemsSnapshot: { type: [snapshotItemSchema], required: true },
    packagingSnapshot: {
      optionId: { type: String, required: true },
      name: { type: String, required: true },
      pricePerHamper: { type: Number, required: true },
      gstRate: { type: Number, required: true },
      totalAmount: { type: Number, required: true },
    },
    brandingSnapshot: {
      enabled: { type: Boolean, default: false },
      hasLogo: { type: Boolean, default: false },
      logoUrl: { type: String, default: '' },
      greetingCardMessage: { type: String, default: '' },
      chargePerHamper: { type: Number, default: 0 },
      gstRate: { type: Number, default: 18 },
      totalAmount: { type: Number, default: 0 },
    },
    pricingBreakdown: {
      productsSubtotal: { type: Number, required: true },
      packagingTotal: { type: Number, required: true },
      brandingTotal: { type: Number, required: true },
      subtotalBeforeDiscount: { type: Number, required: true },
      discountPercent: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
      taxableSubtotal: { type: Number, required: true },
      deliveryCharge: { type: Number, required: true },
      deliveryLabel: { type: String, default: '' },
      gstTotal: { type: Number, required: true },
      gstBreakdownByRate: { type: [gstRateSummarySchema], default: [] },
      grandTotal: { type: Number, required: true },
      perHamperPreTax: { type: Number, required: true },
      perHamperAllInclusive: { type: Number, required: true },
    },
    hamperEcoScore: { type: Number, default: 0 },
    ratesVersion: { type: String, required: true },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: ['Issued', 'Converted', 'Expired'],
      default: 'Issued',
    },
  },
  { timestamps: true }
);

export const Quotation = mongoose.model('Quotation', quotationSchema);
