import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  companyName: z.string().trim().max(150).optional().default(''),
  phone: z.string().trim().max(20).optional().default(''),
  gstin: z.string().trim().max(20).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  companyName: z.string().trim().max(150).optional().default(''),
  phone: z.string().trim().max(20).optional().default(''),
  gstin: z.string().trim().max(20).optional().default(''),
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, companyName, phone, gstin } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Security: role is always forced to 'customer' on public registration
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'customer',
      companyName,
      phone,
      gstin: gstin.toUpperCase(),
    });

    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.put('/me', authenticate, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const { name, companyName, phone, gstin } = req.validatedBody;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, companyName, phone, gstin: gstin.toUpperCase() },
      { new: true }
    );
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
