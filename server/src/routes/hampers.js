import express from 'express';
import { z } from 'zod';
import { Hamper } from '../models/Hamper.js';
import { Product } from '../models/Product.js';
import { PRICING_CONFIG, getPackagingOption } from '../config/pricingConfig.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { uploadLogo } from '../middleware/upload.js';
import { calculateHamperEcoScore } from '../services/ecoScoreService.js';

const router = express.Router();

const hamperBodySchema = z.object({
  name: z.string().trim().min(2, 'Hamper name is required').max(140),
  description: z.string().trim().max(500).optional().default(''),
  occasion: z.string().trim().max(80).optional().default('Corporate Gifting'),
  packagingOptionId: z.string().trim().optional().default('kraft-eco-box'),
  greetingCardMessage: z.string().trim().max(500).optional().default(''),
  logoUrl: z.string().trim().max(500).optional().default(''),
  source: z.enum(['manual', 'template', 'ai-gemini', 'ai-rule-based']).optional().default('manual'),
  items: z
    .array(
      z.object({
        product: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Select at least one product for your hamper'),
});

function enrichHamper(hamperDoc) {
  const obj = hamperDoc.toObject ? hamperDoc.toObject() : hamperDoc;
  const validItems = (obj.items || []).filter((entry) => entry.product && entry.product._id);
  const eco = calculateHamperEcoScore(validItems);
  const productsPrice = validItems.reduce(
    (sum, entry) => sum + (entry.product.price || 0) * entry.quantity,
    0
  );
  const pkgPrice = obj.packaging?.pricePerHamper || 0;
  return {
    ...obj,
    items: validItems,
    ecoScore: eco.score,
    ecoBreakdown: eco,
    perHamperPrice: productsPrice + pkgPrice,
  };
}

router.get('/config', (_req, res) => {
  res.json({
    packagingOptions: PRICING_CONFIG.packagingOptions,
    branding: PRICING_CONFIG.branding,
    bulkDiscounts: PRICING_CONFIG.bulkDiscounts,
    illustrativeNotice: PRICING_CONFIG.illustrativeNotice,
  });
});

router.get('/templates', async (_req, res, next) => {
  try {
    const templates = await Hamper.find({ isTemplate: true })
      .populate('items.product')
      .sort({ createdAt: 1 });
    res.json({ templates: templates.map(enrichHamper) });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const hampers = await Hamper.find({ user: req.user._id, isTemplate: false })
      .populate('items.product')
      .sort({ updatedAt: -1 });
    res.json({ hampers: hampers.map(enrichHamper) });
  } catch (err) {
    next(err);
  }
});

router.post('/upload-logo', authenticate, uploadLogo.single('logo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select a PNG or JPG file (max 2 MB)' });
  }
  res.status(201).json({
    logoUrl: `/uploads/logos/${req.file.filename}`,
    filename: req.file.originalname,
    size: req.file.size,
  });
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const hamper = await Hamper.findById(req.params.id).populate('items.product');
    if (!hamper) {
      return res.status(404).json({ error: 'Hamper not found' });
    }
    if (!hamper.isTemplate) {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      if (req.user.role !== 'admin' && hamper.user?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ error: 'Access denied to this hamper' });
      }
    }
    res.json({ hamper: enrichHamper(hamper) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, validateBody(hamperBodySchema), async (req, res, next) => {
  try {
    const data = req.validatedBody;
    const productIds = data.items.map((i) => i.product);
    const dbProducts = await Product.find({ _id: { $in: productIds }, isActive: true });
    if (dbProducts.length !== new Set(productIds).size) {
      return res.status(400).json({ error: 'One or more selected products are unavailable' });
    }

    const pkg = getPackagingOption(data.packagingOptionId);
    const hamper = await Hamper.create({
      user: req.user._id,
      isTemplate: false,
      name: data.name,
      description: data.description,
      occasion: data.occasion,
      items: data.items,
      packaging: {
        optionId: pkg.id,
        name: pkg.name,
        pricePerHamper: pkg.pricePerHamper,
      },
      greetingCardMessage: data.greetingCardMessage,
      logoUrl: data.logoUrl,
      source: data.source,
    });

    const populated = await hamper.populate('items.product');
    res.status(201).json({ hamper: enrichHamper(populated) });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, validateBody(hamperBodySchema), async (req, res, next) => {
  try {
    const hamper = await Hamper.findById(req.params.id);
    if (!hamper || hamper.isTemplate) {
      return res.status(404).json({ error: 'Saved hamper not found' });
    }
    if (req.user.role !== 'admin' && hamper.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const data = req.validatedBody;
    const productIds = data.items.map((i) => i.product);
    const dbProducts = await Product.find({ _id: { $in: productIds }, isActive: true });
    if (dbProducts.length !== new Set(productIds).size) {
      return res.status(400).json({ error: 'One or more selected products are unavailable' });
    }

    const pkg = getPackagingOption(data.packagingOptionId);
    hamper.name = data.name;
    hamper.description = data.description;
    hamper.occasion = data.occasion;
    hamper.items = data.items;
    hamper.packaging = {
      optionId: pkg.id,
      name: pkg.name,
      pricePerHamper: pkg.pricePerHamper,
    };
    hamper.greetingCardMessage = data.greetingCardMessage;
    hamper.logoUrl = data.logoUrl;
    hamper.source = data.source;
    await hamper.save();

    const populated = await hamper.populate('items.product');
    res.json({ hamper: enrichHamper(populated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const hamper = await Hamper.findById(req.params.id);
    if (!hamper || hamper.isTemplate) {
      return res.status(404).json({ error: 'Saved hamper not found' });
    }
    if (req.user.role !== 'admin' && hamper.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    await hamper.deleteOne();
    res.json({ message: 'Hamper removed' });
  } catch (err) {
    next(err);
  }
});

export default router;
