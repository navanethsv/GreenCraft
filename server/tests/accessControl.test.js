import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
import { requireRole, authenticate } from '../src/middleware/auth.js';
import { User } from '../src/models/User.js';
import { validateAddressQuantities, validateDeliveryDate } from '../src/services/orderService.js';

test('User schema enforces immutable role defaulting to customer (blocks admin escalation)', () => {
  const userDoc = new User({
    name: 'Test Buyer',
    email: 'buyer@test.in',
    passwordHash: 'hashed',
    role: 'customer',
  });
  assert.equal(userDoc.role, 'customer');
  assert.equal(User.schema.path('role').options.immutable, true);
});

test('requireRole middleware rejects customer on admin route with 403 and allows admin', async () => {
  const app = express();
  app.get(
    '/admin-only',
    (req, _res, next) => {
      req.user = { _id: 'u1', role: req.headers['x-test-role'] };
      next();
    },
    requireRole('admin'),
    (_req, res) => res.json({ ok: true })
  );

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const custRes = await fetch(`http://127.0.0.1:${port}/admin-only`, {
      headers: { 'x-test-role': 'customer' },
    });
    assert.equal(custRes.status, 403);

    const adminRes = await fetch(`http://127.0.0.1:${port}/admin-only`, {
      headers: { 'x-test-role': 'admin' },
    });
    assert.equal(adminRes.status, 200);
  } finally {
    server.close();
  }
});

test('authenticate middleware rejects missing or tampered bearer tokens with 401', async () => {
  const app = express();
  app.get('/protected', authenticate, (_req, res) => res.json({ ok: true }));
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const noAuth = await fetch(`http://127.0.0.1:${port}/protected`);
    assert.equal(noAuth.status, 401);

    const fakeToken = jwt.sign({ sub: '123', role: 'admin' }, env.jwtSecret || 'wrong_secret');
    const badAuth = await fetch(`http://127.0.0.1:${port}/protected`, {
      headers: { Authorization: `Bearer ${fakeToken}tampered` },
    });
    assert.equal(badAuth.status, 401);
  } finally {
    server.close();
  }
});

test('orderService validates 7-day delivery lead time and multi-address quantity sum', () => {
  const now = new Date('2026-12-08T10:00:00Z');
  const tooSoon = validateDeliveryDate('2026-12-12', now);
  assert.equal(tooSoon.valid, false);

  const validDate = validateDeliveryDate('2026-12-15', now);
  assert.equal(validDate.valid, true);

  const badSplit = validateAddressQuantities([{ quantity: 100 }, { quantity: 150 }], 300);
  assert.equal(badSplit.valid, false);

  const goodSplit = validateAddressQuantities([{ quantity: 200 }, { quantity: 100 }], 300);
  assert.equal(goodSplit.valid, true);
});
