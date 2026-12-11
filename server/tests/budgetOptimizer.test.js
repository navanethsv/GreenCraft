import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMinimumBudget,
  optimizeOptionToBudget,
} from '../src/services/budgetOptimizer.js';
import { PRICING_CONFIG } from '../src/config/pricingConfig.js';

const mockProducts = [
  { _id: 'p1', name: 'Luxury Power Bank', category: 'Tech & Desk', price: 1250, ecoScore: 60, stock: 1000, minOrderQty: 10 },
  { _id: 'p2', name: 'Bamboo Pen', category: 'Eco Stationery', price: 35, ecoScore: 85, stock: 5000, minOrderQty: 50 },
  { _id: 'p3', name: 'Roasted Almonds', category: 'Gourmet & Wellness', price: 320, ecoScore: 78, stock: 2000, minOrderQty: 20 },
  { _id: 'p4', name: 'Terracotta Diyas', category: 'Festive & Decor', price: 120, ecoScore: 82, stock: 2000, minOrderQty: 25 },
  { _id: 'p5', name: 'Brass Akhand Diya', category: 'Festive & Decor', price: 440, ecoScore: 65, stock: 1500, minOrderQty: 15 },
];

test('computeMinimumBudget returns cheapest eligible product + cheapest packaging', () => {
  const minBudget = computeMinimumBudget(mockProducts, PRICING_CONFIG.packagingOptions);
  // Cheapest product = ₹35 (Bamboo Pen), cheapest packaging = ₹45 (Recycled Mailer) => ₹80
  assert.equal(minBudget, 80);
});

test('optimizeOptionToBudget brings an over-budget AI recommendation within budget', () => {
  const expensivePkg = PRICING_CONFIG.packagingOptions.find((p) => p.id === 'jute-bamboo-hamper'); // ₹180
  const result = optimizeOptionToBudget({
    items: [
      { product: mockProducts[0], quantity: 2, reason: 'Tech' }, // 2500
      { product: mockProducts[2], quantity: 1, reason: 'Almonds' }, // 320
      { product: mockProducts[3], quantity: 1, reason: 'Diyas' }, // 120
    ],
    packagingOption: expensivePkg,
    packagingOptions: PRICING_CONFIG.packagingOptions,
    budgetPerHamper: 1200,
    eligibleProducts: mockProducts,
    hamperCount: 300,
    mustHaveIds: [],
  });

  assert.equal(result.fitsBudget, true);
  assert.equal(result.budgetOptimized, true);
  assert.ok(result.perHamperPrice <= 1200, `Expected <= 1200, got ${result.perHamperPrice}`);
});

test('optimizeOptionToBudget preserves must-have items while optimizing other items', () => {
  const pkg = PRICING_CONFIG.packagingOptions[1]; // ₹75
  const result = optimizeOptionToBudget({
    items: [
      { product: mockProducts[2], quantity: 1, reason: 'Must have almonds' }, // 320
      { product: mockProducts[0], quantity: 1, reason: 'Overpriced tech' }, // 1250
    ],
    packagingOption: pkg,
    packagingOptions: PRICING_CONFIG.packagingOptions,
    budgetPerHamper: 600,
    eligibleProducts: mockProducts,
    hamperCount: 100,
    mustHaveIds: ['p3'],
  });

  assert.equal(result.fitsBudget, true);
  assert.ok(result.items.some((i) => i.product._id === 'p3'));
  assert.ok(result.perHamperPrice <= 600);
});
