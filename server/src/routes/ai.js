import express from 'express';
import { z } from 'zod';
import { aiLimiter } from '../middleware/rateLimiters.js';
import { validateBody } from '../middleware/validate.js';
import { recommendHampers } from '../services/aiAssistantService.js';

const router = express.Router();

const recommendSchema = z
  .object({
    prompt: z.string().trim().max(1000).optional().default(''),
    occasion: z.string().trim().max(80).optional().default(''),
    budgetPerHamper: z.coerce.number().min(10).max(50000).optional(),
    quantity: z.coerce.number().int().min(1).max(20000).optional(),
    categories: z.array(z.string().trim()).optional().default([]),
    ecoPreference: z.enum(['balanced', 'high']).optional(),
    mustHaveItems: z.array(z.string().trim()).optional().default([]),
  })
  .refine(
    (data) => Boolean(data.prompt.trim() || data.occasion || data.budgetPerHamper),
    'Provide either a plain-English request or gifting requirements.'
  );

router.post('/recommend', aiLimiter, validateBody(recommendSchema), async (req, res, next) => {
  try {
    const result = await recommendHampers(req.validatedBody);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
