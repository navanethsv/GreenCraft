import express from 'express';
import { z } from 'zod';
import { Order } from '../models/Order.js';
import { Quotation } from '../models/Quotation.js';
import { Product } from '../models/Product.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  deductStockSafely,
  restoreStockSafely,
  validateAddressQuantities,
  validateDeliveryDate,
} from '../services/orderService.js';

const router = express.Router();

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'In Production',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const addressSchema = z.object({
  label: z.string().trim().min(1, 'Address label is required').max(60),
  recipientName: z.string().trim().min(2, 'Recipient name is required').max(100),
  phone: z.string().trim().min(6, 'Recipient phone is required').max(20),
  addressLine1: z.string().trim().min(4, 'Address line 1 is required').max(200),
  addressLine2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  pincode: z.string().trim().min(4, 'Pincode is required').max(12),
  quantity: z.coerce.number().int().min(1),
});

const createOrderSchema = z.object({
  quotationId: z.string().trim().min(1, 'Quotation ID is required'),
  deliveryDate: z.string().trim().min(1, 'Delivery date is required'),
  deliveryAddresses: z.array(addressSchema).min(1),
  specialInstructions: z.string().trim().max(500).optional().default(''),
});

const statusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
});

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${year}-${rand}`;
}

router.post('/', authenticate, validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const quotation = await Quotation.findById(data.quotationId);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }
    if (req.user.role !== 'admin' && quotation.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this quotation' });
    }
    if (quotation.status === 'Converted') {
      return res.status(400).json({ error: 'This quotation has already been converted to an order.' });
    }
    if (new Date(quotation.validUntil) < new Date()) {
      return res.status(400).json({ error: 'This quotation has expired. Please generate a fresh quote.' });
    }

    const dateCheck = validateDeliveryDate(data.deliveryDate);
    if (!dateCheck.valid) {
      return res.status(400).json({ error: dateCheck.error });
    }

    const qtyCheck = validateAddressQuantities(data.deliveryAddresses, quotation.quantity);
    if (!qtyCheck.valid) {
      return res.status(400).json({ error: qtyCheck.error });
    }

    // Safely check and deduct inventory before creating the order
    await deductStockSafely(quotation.itemsSnapshot);

    let order;
    try {
      order = await Order.create({
        orderNumber: generateOrderNumber(),
        user: quotation.user,
        quotation: quotation._id,
        quotationNumber: quotation.quotationNumber,
        hamperName: quotation.hamperName,
        companyName: quotation.companyName,
        contactPerson: quotation.contactPerson,
        email: quotation.email,
        phone: quotation.phone,
        gstin: quotation.gstin,
        quantity: quotation.quantity,
        itemsSnapshot: quotation.itemsSnapshot,
        packagingSnapshot: quotation.packagingSnapshot,
        brandingSnapshot: quotation.brandingSnapshot,
        pricingBreakdown: quotation.pricingBreakdown,
        deliveryDate: dateCheck.date,
        deliveryAddresses: data.deliveryAddresses,
        specialInstructions: data.specialInstructions,
        paymentNote: 'Payment: to be arranged offline',
        status: 'Pending',
        statusHistory: [
          {
            status: 'Pending',
            note: 'Order submitted from approved quotation. Payment to be arranged offline.',
            updatedBy: req.user._id,
            updatedAt: new Date(),
          },
        ],
        stockDeducted: true,
      });

      quotation.status = 'Converted';
      await quotation.save();
    } catch (createErr) {
      await restoreStockSafely(quotation.itemsSnapshot).catch(() => {});
      throw createErr;
    }

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this order' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  authenticate,
  requireRole('admin'),
  validateBody(statusUpdateSchema),
  async (req, res, next) => {
    try {
      const { status, note } = req.validatedBody;
      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      if (order.status === 'Cancelled' && status !== 'Cancelled') {
        return res
          .status(400)
          .json({ error: 'Cancelled orders cannot be reopened after stock restoration.' });
      }

      if (status === 'Cancelled' && order.stockDeducted) {
        await restoreStockSafely(order.itemsSnapshot);
        order.stockDeducted = false;
      }

      order.status = status;
      order.statusHistory.push({
        status,
        note: note || `Status updated to ${status}`,
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });
      await order.save();

      res.json({ order });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this order' });
    }
    if (order.status === 'Cancelled') {
      return res.status(400).json({ error: 'Order is already cancelled' });
    }
    if (!isAdmin && !['Pending', 'Confirmed'].includes(order.status)) {
      return res.status(400).json({
        error: 'Only Pending or Confirmed orders can be cancelled by customers.',
      });
    }
    if (order.status === 'Delivered') {
      return res.status(400).json({ error: 'Delivered orders cannot be cancelled.' });
    }

    if (order.stockDeducted) {
      await restoreStockSafely(order.itemsSnapshot);
      order.stockDeducted = false;
    }

    order.status = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: isAdmin ? 'Cancelled by administrator (stock restored).' : 'Cancelled by buyer (stock restored).',
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });
    await order.save();

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reorder', authenticate, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this order' });
    }

    const ids = (order.itemsSnapshot || []).map((i) => i.productId);
    const activeProducts = await Product.find({ _id: { $in: ids }, isActive: true });
    const prodMap = new Map(activeProducts.map((p) => [String(p._id), p]));

    const draftItems = [];
    for (const snap of order.itemsSnapshot || []) {
      const prod = prodMap.get(String(snap.productId));
      if (prod) {
        draftItems.push({
          product: prod,
          quantity: snap.quantityPerHamper || 1,
        });
      }
    }

    if (draftItems.length === 0) {
      return res
        .status(400)
        .json({ error: 'None of the products from this order are currently active.' });
    }

    res.json({
      reorderDraft: {
        name: `${order.hamperName} (Reorder)`,
        items: draftItems,
        packagingOptionId: order.packagingSnapshot?.optionId || 'kraft-eco-box',
        greetingCardMessage: order.brandingSnapshot?.greetingCardMessage || '',
        logoUrl: order.brandingSnapshot?.logoUrl || '',
        suggestedQuantity: order.quantity,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
