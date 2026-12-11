import { PRICING_CONFIG, getPackagingOption } from '../config/pricingConfig.js';
import { calculateHamperEcoScore } from './ecoScoreService.js';

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function getBulkDiscountRule(quantity) {
  const sorted = [...PRICING_CONFIG.bulkDiscounts].sort(
    (a, b) => b.minQuantity - a.minQuantity
  );
  return sorted.find((rule) => quantity >= rule.minQuantity) || null;
}

export function getDeliveryRule(taxableAmount) {
  const sorted = [...PRICING_CONFIG.deliverySlabs].sort(
    (a, b) => b.minTaxableOrderValue - a.minTaxableOrderValue
  );
  return (
    sorted.find((slab) => taxableAmount >= slab.minTaxableOrderValue) ||
    PRICING_CONFIG.deliverySlabs[PRICING_CONFIG.deliverySlabs.length - 1]
  );
}

/**
 * Computes full B2B quotation pricing snapshot using PRICING_CONFIG.
 * Never trusts client-supplied prices or totals.
 */
export function calculateQuotationPricing({
  items, // [{ product: DBProduct, quantity: numberPerHamper }]
  quantity, // number of hampers
  packagingOptionId,
  hasLogo = false,
  greetingCardMessage = '',
  includeBranding = false,
}) {
  const hamperQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const pkg = getPackagingOption(packagingOptionId);
  const brandingEnabled = Boolean(includeBranding || hasLogo || (greetingCardMessage || '').trim());

  const discountRule = getBulkDiscountRule(hamperQty);
  const discountPercent = discountRule ? discountRule.discountPercent : 0;
  const discountFactor = 1 - discountPercent / 100;

  const gstMap = new Map();
  const addGst = (rate, taxable, gst) => {
    const prev = gstMap.get(rate) || { rate, taxableAmount: 0, gstAmount: 0 };
    prev.taxableAmount = round2(prev.taxableAmount + taxable);
    prev.gstAmount = round2(prev.gstAmount + gst);
    gstMap.set(rate, prev);
  };

  let productsSubtotal = 0;
  const itemsSnapshot = items.map((entry) => {
    const prod = entry.product;
    const qtyPerHamper = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    const totalUnits = qtyPerHamper * hamperQty;
    const rawLine = round2(prod.price * totalUnits);
    productsSubtotal = round2(productsSubtotal + rawLine);

    const discountedLineTaxable = round2(rawLine * discountFactor);
    const lineGst = round2(discountedLineTaxable * (prod.gstRate / 100));
    addGst(prod.gstRate, discountedLineTaxable, lineGst);

    return {
      productId: prod._id,
      name: prod.name,
      category: prod.category,
      image: prod.image || '',
      unitPrice: prod.price,
      gstRate: prod.gstRate,
      quantityPerHamper: qtyPerHamper,
      totalUnits,
      lineTaxableAmount: rawLine,
      lineGstAmount: lineGst,
      ecoScore: prod.ecoScore || 0,
    };
  });

  const packagingTotal = round2(pkg.pricePerHamper * hamperQty);
  const brandingPerHamper = brandingEnabled
    ? PRICING_CONFIG.branding.customBrandingChargePerHamper
    : 0;
  const brandingTotal = round2(brandingPerHamper * hamperQty);

  const subtotalBeforeDiscount = round2(productsSubtotal + packagingTotal + brandingTotal);
  const discountAmount = round2(subtotalBeforeDiscount * (discountPercent / 100));
  const taxableSubtotal = round2(subtotalBeforeDiscount - discountAmount);

  // Packaging & branding GST (after proportional bulk discount)
  const discountedPkgTaxable = round2(packagingTotal * discountFactor);
  addGst(pkg.gstRate, discountedPkgTaxable, round2(discountedPkgTaxable * (pkg.gstRate / 100)));

  if (brandingTotal > 0) {
    const discountedBrandTaxable = round2(brandingTotal * discountFactor);
    addGst(
      PRICING_CONFIG.branding.gstRate,
      discountedBrandTaxable,
      round2(discountedBrandTaxable * (PRICING_CONFIG.branding.gstRate / 100))
    );
  }

  const deliveryRule = getDeliveryRule(taxableSubtotal);
  const deliveryCharge = round2(deliveryRule.charge);
  if (deliveryCharge > 0) {
    addGst(
      PRICING_CONFIG.deliveryGstRate,
      deliveryCharge,
      round2(deliveryCharge * (PRICING_CONFIG.deliveryGstRate / 100))
    );
  }

  const gstBreakdownByRate = [...gstMap.values()].sort((a, b) => a.rate - b.rate);
  const gstTotal = round2(gstBreakdownByRate.reduce((sum, g) => sum + g.gstAmount, 0));
  const grandTotal = round2(taxableSubtotal + deliveryCharge + gstTotal);

  const eco = calculateHamperEcoScore(items);

  return {
    itemsSnapshot,
    packagingSnapshot: {
      optionId: pkg.id,
      name: pkg.name,
      pricePerHamper: pkg.pricePerHamper,
      gstRate: pkg.gstRate,
      totalAmount: packagingTotal,
    },
    brandingSnapshot: {
      enabled: brandingEnabled,
      hasLogo: Boolean(hasLogo),
      logoUrl: '',
      greetingCardMessage: (greetingCardMessage || '').trim(),
      chargePerHamper: brandingPerHamper,
      gstRate: PRICING_CONFIG.branding.gstRate,
      totalAmount: brandingTotal,
    },
    pricingBreakdown: {
      productsSubtotal,
      packagingTotal,
      brandingTotal,
      subtotalBeforeDiscount,
      discountPercent,
      discountAmount,
      taxableSubtotal,
      deliveryCharge,
      deliveryLabel: deliveryRule.label,
      gstTotal,
      gstBreakdownByRate,
      grandTotal,
      perHamperPreTax: round2(taxableSubtotal / hamperQty),
      perHamperAllInclusive: round2(grandTotal / hamperQty),
    },
    hamperEcoScore: eco.score,
    ratesVersion: PRICING_CONFIG.ratesVersion,
  };
}
