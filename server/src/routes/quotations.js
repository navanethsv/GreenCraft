import express from 'express';
import { z } from 'zod';
import { Quotation } from '../models/Quotation.js';
import { Product } from '../models/Product.js';
import { PRICING_CONFIG } from '../config/pricingConfig.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { calculateQuotationPricing } from '../services/pricingService.js';
import { streamQuotationPdf } from '../services/pdfService.js';

const router = express.Router();

const itemInputSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(50),
});

const previewSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(50000),
  packagingOptionId: z.string().trim().optional().default('kraft-eco-box'),
  hasLogo: z.coerce.boolean().optional().default(false),
  greetingCardMessage: z.string().trim().max(500).optional().default(''),
  includeBranding: z.coerce.boolean().optional().default(false),
  items: z.array(itemInputSchema).min(1, 'At least one item is required'),
});

const createQuotationSchema = previewSchema.extend({
  hamperId: z.string().trim().nullable().optional(),
  hamperName: z.string().trim().min(1).max(140).optional().default('Custom Corporate Hamper'),
  companyName: z.string().trim().min(2, 'Company name is required').max(150),
  contactPerson: z.string().trim().min(2, 'Contact person is required').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: z.string().trim().min(6, 'Phone number is required').max(20),
  gstin: z.string().trim().max(20).optional().default(''),
  logoUrl: z.string().trim().max(500).optional().default(''),
});

async function resolveDbItems(rawItems) {
  const ids = rawItems.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const resolved = [];
  for (const entry of rawItems) {
    const product = prodMap.get(String(entry.productId));
    if (!product) {
      const err = new Error('One or more selected products are no longer available.');
      err.statusCode = 400;
      throw err;
    }
    resolved.push({ product, quantity: entry.quantity });
  }
  return resolved;
}

function generateQuotationNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `QT-${year}-${rand}`;
}

router.post('/preview', authenticate, validateBody(previewSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const resolvedItems = await resolveDbItems(data.items);
    const calculation = calculateQuotationPricing({
      items: resolvedItems,
      quantity: data.quantity,
      packagingOptionId: data.packagingOptionId,
      hasLogo: data.hasLogo,
      greetingCardMessage: data.greetingCardMessage,
      includeBranding: data.includeBranding,
    });
    res.json({
      ...calculation,
      illustrativeNotice: PRICING_CONFIG.illustrativeNotice,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, validateBody(createQuotationSchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const resolvedItems = await resolveDbItems(data.items);
    const calculation = calculateQuotationPricing({
      items: resolvedItems,
      quantity: data.quantity,
      packagingOptionId: data.packagingOptionId,
      hasLogo: data.hasLogo || Boolean(data.logoUrl),
      greetingCardMessage: data.greetingCardMessage,
      includeBranding: data.includeBranding,
    });

    calculation.brandingSnapshot.logoUrl = data.logoUrl || '';

    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + PRICING_CONFIG.quotationValidityDays);

    const quotation = await Quotation.create({
      quotationNumber: generateQuotationNumber(),
      user: req.user._id,
      hamper: data.hamperId || null,
      hamperName: data.hamperName,
      companyName: data.companyName,
      contactPerson: data.contactPerson,
      email: data.email,
      phone: data.phone,
      gstin: (data.gstin || '').toUpperCase(),
      quantity: data.quantity,
      ...calculation,
      validUntil,
      status: 'Issued',
    });

    res.status(201).json({ quotation });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
    const quotations = await Quotation.find(filter).sort({ createdAt: -1 });
    res.json({ quotations });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }
    if (req.user.role !== 'admin' && quotation.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this quotation' });
    }
    res.json({
      quotation,
      illustrativeNotice: PRICING_CONFIG.illustrativeNotice,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/pdf', authenticate, async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ error: 'Quotation not found' });
    }
    if (req.user.role !== 'admin' && quotation.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied to this quotation PDF' });
    }
    streamQuotationPdf(quotation, res);
  } catch (err) {
    next(err);
  }
});

export default router;
