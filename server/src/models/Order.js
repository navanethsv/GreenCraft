import mongoose from 'mongoose';

const deliveryAddressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const statusEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'In Production', 'Shipped', 'Delivered', 'Cancelled'],
      required: true,
    },
    note: { type: String, trim: true, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      required: true,
    },
    quotationNumber: { type: String, required: true },
    hamperName: { type: String, required: true },
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    gstin: { type: String, trim: true, uppercase: true, default: '' },
    quantity: { type: Number, required: true, min: 1 },

    itemsSnapshot: { type: [mongoose.Schema.Types.Mixed], required: true },
    packagingSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    brandingSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    pricingBreakdown: { type: mongoose.Schema.Types.Mixed, required: true },

    deliveryDate: { type: Date, required: true },
    deliveryAddresses: { type: [deliveryAddressSchema], required: true },
    specialInstructions: { type: String, trim: true, default: '', maxlength: 500 },
    paymentNote: {
      type: String,
      default: 'Payment: to be arranged offline',
    },

    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'In Production', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    statusHistory: { type: [statusEventSchema], default: [] },
    stockDeducted: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
