import express from 'express';
import { z } from 'zod';
import { Supplier } from '../models/Supplier.js';
import { Product } from '../models/Product.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(140),
  contactPerson: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(6).max(20),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  leadTimeDays: z.coerce.number().int().min(1).max(60).default(5),
  sustainabilityFocus: z.string().trim().max(300).optional().default(''),
  isActive: z.coerce.boolean().optional().default(true),
});

router.get('/', authenticate, requireRole('admin'), async (_req, res, next) => {
  try {
    const [suppliers, productCounts] = await Promise.all([
      Supplier.find().sort({ name: 1 }).lean(),
      Product.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$supplier', count: { $sum: 1 }, totalStock: { $sum: '$stock' } } },
      ]),
    ]);

    const countMap = new Map(productCounts.map((c) => [c._id.toString(), c]));
    const enriched = suppliers.map((s) => {
      const stats = countMap.get(s._id.toString());
      return {
        ...s,
        productCount: stats?.count || 0,
        totalStock: stats?.totalStock || 0,
      };
    });

    res.json({ suppliers: enriched });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticate,
  requireRole('admin'),
  validateBody(supplierSchema),
  async (req, res, next) => {
    try {
      const supplier = await Supplier.create(req.validatedBody);
      res.status(201).json({ supplier });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  requireRole('admin'),
  validateBody(supplierSchema),
  async (req, res, next) => {
    try {
      const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.validatedBody, {
        new: true,
        runValidators: true,
      });
      if (!supplier) {
        return res.status(404).json({ error: 'Supplier not found' });
      }
      res.json({ supplier });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
