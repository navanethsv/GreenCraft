import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuotationPricing } from '../src/services/pricingService.js';
import { PRICING_CONFIG } from '../src/config/pricingConfig.js';

const sampleProductA = {
  _id: 'prodA',
  name: 'Copper Bottle',
  category: 'Drinkware',
  price: 500,
  gstRate: 12,
  ecoScore: 78,
  image: '/images/products/copper.svg',
};

const sampleProductB = {
  _id: 'prodB',
  name: 'Seed Paper Journal',
  category: 'Eco Stationery',
  price: 200,
  gstRate: 18,
  ecoScore: 90,
  image: '/images/products/journal.svg',
};

test('pricingService applies 0% discount under 100 hampers and splits GST by item rate', () => {
  const result = calculateQuotationPricing({
    items: [
      { product: sampleProductA, quantity: 1 },
      { product: sampleProductB, quantity: 2 },
    ],
    quantity: 50,
    packagingOptionId: 'kraft-eco-box', // ₹75/hamper, 18% GST
    hasLogo: false,
    greetingCardMessage: '',
    includeBranding: false,
  });

  const p = result.pricingBreakdown;
  // Products per hamper = 500 + (2 * 200) = 900; 50 hampers = 45,000
  assert.equal(p.productsSubtotal, 45000);
  // Packaging = 75 * 50 = 3,750
  assert.equal(p.packagingTotal, 3750);
  assert.equal(p.brandingTotal, 0);
  assert.equal(p.discountPercent, 0);
  assert.equal(p.discountAmount, 0);
  assert.equal(p.taxableSubtotal, 48750);
  assert.equal(p.deliveryCharge, 1500);

  // GST: 12% on (500*50=25,000) = 3,000; 18% on (20,000 + 3,750 + 1,500 = 25,250) = 4,545
  const gst12 = p.gstBreakdownByRate.find((g) => g.rate === 12);
  const gst18 = p.gstBreakdownByRate.find((g) => g.rate === 18);
  assert.equal(gst12.gstAmount, 3000);
  assert.equal(gst18.gstAmount, 4545);
  assert.equal(p.gstTotal, 7545);
  assert.equal(p.grandTotal, 48750 + 1500 + 7545);
});

test('pricingService applies 5% bulk discount for 100+ hampers and branding charge when logo present', () => {
  const result = calculateQuotationPricing({
    items: [{ product: sampleProductA, quantity: 1 }],
    quantity: 300,
    packagingOptionId: 'recycled-mailer', // ₹45/hamper
    hasLogo: true,
    greetingCardMessage: 'Happy Diwali!',
    includeBranding: true,
  });

  const p = result.pricingBreakdown;
  assert.equal(p.productsSubtotal, 150000);
  assert.equal(p.packagingTotal, 13500);
  assert.equal(
    p.brandingTotal,
    PRICING_CONFIG.branding.customBrandingChargePerHamper * 300
  );
  assert.equal(p.discountPercent, 5);
  assert.equal(
    p.discountAmount,
    Math.round(p.subtotalBeforeDiscount * 0.05 * 100) / 100
  );
  assert.equal(p.deliveryCharge, 2500);
});

test('pricingService applies 10% bulk discount for 500+ hampers and complimentary freight >= ₹2,50,000', () => {
  const result = calculateQuotationPricing({
    items: [{ product: sampleProductA, quantity: 1 }],
    quantity: 600,
    packagingOptionId: 'kraft-eco-box',
    hasLogo: false,
    includeBranding: false,
  });

  const p = result.pricingBreakdown;
  assert.equal(p.discountPercent, 10);
  // (500 + 75) * 600 = 345,000 -> -10% = 310,500 (>= 250,000) -> deliveryCharge = 0
  assert.equal(p.taxableSubtotal, 310500);
  assert.equal(p.deliveryCharge, 0);
});
