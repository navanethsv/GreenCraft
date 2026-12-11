import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { Product } from '../models/Product.js';
import { Supplier } from '../models/Supplier.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { calculateProductEcoScore } from '../services/ecoScoreService.js';
import { writeProductSvgFile } from '../seed/svgGenerator.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SVG_OUTPUT_DIR = path.resolve(__dirname, '../../../client/public/images/products');

const CATEGORIES = [
  'Drinkware',
  'Tech & Desk',
  'Eco Stationery',
  'Gourmet & Wellness',
  'Bags & Apparel',
  'Festive & Decor',
];

const sustainabilityInputSchema = z.object({
  recycledContentPercent: z.coerce.number().min(0).max(100).default(0),
  reusable: z.coerce.boolean().default(false),
  biodegradable: z.coerce.boolean().default(false),
  plasticFreePackaging: z.coerce.boolean().default(false),
  certifications: z.array(z.string().trim().min(1)).optional().default([]),
});

const productBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(1500),
  category: z.enum(CATEGORIES),
  price: z.coerce.number().min(1).max(100000),
  gstRate: z.coerce
    .number()
    .refine((v) => [0, 5, 12, 18, 28].includes(v), 'GST rate must be 0, 5, 12, 18, or 28'),
  stock: z.coerce.number().int().min(0),
  minOrderQty: z.coerce.number().int().min(1).default(10),
  image: z.string().trim().optional().default(''),
  occasions: z.array(z.string().trim().min(1)).optional().default([]),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  supplier: z.string().trim().min(1, 'Supplier is required'),
  isCustomizable: z.coerce.boolean().default(false),
  isActive: z.coerce.boolean().optional().default(true),
  sustainability: sustainabilityInputSchema.optional().default({}),
});

const stockUpdateSchema = z.object({
  stock: z.coerce.number().int().min(0),
});

function toSlug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      occasion = '',
      minPrice,
      maxPrice,
      minEcoScore,
      inStockOnly,
      customizable,
      includeInactive,
      sort = 'eco_desc',
      page = 1,
      limit = 60,
    } = req.query;

    const filter = {};
    const isAdmin = req.user?.role === 'admin';
    if (!(isAdmin && includeInactive === 'true')) {
      filter.isActive = true;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { tags: regex }];
    }

    if (category.trim()) {
      const cats = category
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cats.length > 0) filter.category = { $in: cats };
    }

    if (occasion.trim()) {
      filter.occasions = { $in: [new RegExp(`^${occasion.trim()}$`, 'i')] };
    }

    if (minPrice !== undefined && minPrice !== '') {
      filter.price = { ...filter.price, $gte: Number(minPrice) || 0 };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.price = { ...filter.price, $lte: Number(maxPrice) || 1000000 };
    }
    if (minEcoScore !== undefined && minEcoScore !== '') {
      filter.ecoScore = { $gte: Number(minEcoScore) || 0 };
    }
    if (inStockOnly === 'true') {
      filter.stock = { $gt: 0 };
    }
    if (customizable === 'true') {
      filter.isCustomizable = true;
    }

    const sortMap = {
      price_asc: { price: 1, name: 1 },
      price_desc: { price: -1, name: 1 },
      eco_desc: { ecoScore: -1, price: 1 },
      newest: { createdAt: -1 },
      stock_asc: { stock: 1 },
    };
    const sortQuery = sortMap[sort] || sortMap.eco_desc;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 60));

    const [products, total, allOccasions] = await Promise.all([
      Product.find(filter)
        .populate('supplier', 'name city state leadTimeDays')
        .sort(sortQuery)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Product.countDocuments(filter),
      Product.distinct('occasions', { isActive: true }),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      facets: {
        categories: CATEGORIES,
        occasions: allOccasions.sort(),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      'supplier',
      'name contactPerson city state leadTimeDays sustainabilityFocus'
    );
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const ecoDetails = calculateProductEcoScore(product.sustainability);
    res.json({ product, ecoDetails });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(productBodySchema),
  async (req, res, next) => {
    try {
      const data = req.validatedBody;
      const supplierExists = await Supplier.findById(data.supplier);
      if (!supplierExists) {
        return res.status(400).json({ error: 'Selected supplier does not exist' });
      }

      let slug = toSlug(data.name);
      const existingSlug = await Product.findOne({ slug });
      if (existingSlug) {
        slug = `${slug}-${Date.now().toString().slice(-4)}`;
      }

      const { score: ecoScore } = calculateProductEcoScore(data.sustainability);
      const imagePath =
        data.image ||
        writeProductSvgFile(SVG_OUTPUT_DIR, {
          slug,
          name: data.name,
          category: data.category,
          ecoScore,
        });

      const product = await Product.create({
        ...data,
        slug,
        image: imagePath,
        ecoScore,
      });

      const populated = await product.populate('supplier', 'name city state leadTimeDays');
      res.status(201).json({ product: populated });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  requireRole('admin'),
  validateBody(productBodySchema),
  async (req, res, next) => {
    try {
      const data = req.validatedBody;
      const existing = await Product.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const supplierExists = await Supplier.findById(data.supplier);
      if (!supplierExists) {
        return res.status(400).json({ error: 'Selected supplier does not exist' });
      }

      const { score: ecoScore } = calculateProductEcoScore(data.sustainability);
      let imagePath = data.image || existing.image;
      if (imagePath.startsWith('/images/products/')) {
        imagePath = writeProductSvgFile(SVG_OUTPUT_DIR, {
          slug: existing.slug,
          name: data.name,
          category: data.category,
          ecoScore,
        });
      }

      Object.assign(existing, {
        ...data,
        image: imagePath,
        ecoScore,
      });
      await existing.save();

      const populated = await existing.populate('supplier', 'name city state leadTimeDays');
      res.json({ product: populated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/stock',
  authenticate,
  requireRole('admin'),
  validateBody(stockUpdateSchema),
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        { $set: { stock: req.validatedBody.stock } },
        { new: true }
      ).populate('supplier', 'name city state leadTimeDays');

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ product });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product archived from catalogue', product });
  } catch (err) {
    next(err);
  }
});

export default router;
