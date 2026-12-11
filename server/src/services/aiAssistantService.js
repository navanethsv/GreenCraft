import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { PRICING_CONFIG, getPackagingOption } from '../config/pricingConfig.js';
import { Product } from '../models/Product.js';
import {
  computeMinimumBudget,
  optimizeOptionToBudget,
} from './budgetOptimizer.js';

const OCCASION_KEYWORDS = [
  { key: 'Diwali', patterns: ['diwali', 'deepavali', 'festive'] },
  { key: 'Employee Welcome', patterns: ['welcome', 'onboarding', 'new hire', 'joining'] },
  { key: 'New Year', patterns: ['new year', '2027', 'calendar', 'diary'] },
  { key: 'Client Appreciation', patterns: ['client', 'executive', 'appreciation', 'vip', 'partner'] },
  { key: 'Conference', patterns: ['conference', 'summit', 'event', 'delegate', 'seminar'] },
];

export function parsePromptIntent(prompt = '', explicit = {}) {
  const lower = String(prompt || '').toLowerCase();

  let detectedQuantity = null;
  const qtyMatch =
    lower.match(/\b(\d{1,5})\s*(?:hampers?|kits?|boxes?|gifts?|packs?|units?)\b/i) ||
    lower.match(/\b(?:for|need|order|qty|quantity)\s*(\d{1,5})\b/i);
  if (qtyMatch) {
    detectedQuantity = Number(qtyMatch[1]);
  }

  let detectedBudget = null;
  const budgetMatch =
    lower.match(/(?:₹|rs\.?|inr)\s*([\d,]+)/i) ||
    lower.match(/\b(?:under|budget|at|around|max)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)\b/i) ||
    lower.match(/([\d,]+)\s*(?:each|per hamper|per box|per kit|\/-)/i);
  if (budgetMatch) {
    detectedBudget = Number(budgetMatch[1].replace(/,/g, ''));
  }

  let detectedOccasion = '';
  for (const entry of OCCASION_KEYWORDS) {
    if (entry.patterns.some((p) => lower.includes(p))) {
      detectedOccasion = entry.key;
      break;
    }
  }

  const ecoWords = ['eco', 'sustainable', 'green', 'plastic-free', 'bamboo', 'recycled', 'biodegradable'];
  const detectedEco = ecoWords.some((w) => lower.includes(w)) ? 'high' : 'balanced';

  return {
    prompt: String(prompt || '').trim(),
    occasion: explicit.occasion || detectedOccasion || 'Corporate Gifting',
    budgetPerHamper: Number(explicit.budgetPerHamper) || detectedBudget || 1000,
    quantity: Math.max(1, Number(explicit.quantity) || detectedQuantity || 100),
    categories: Array.isArray(explicit.categories) ? explicit.categories.filter(Boolean) : [],
    ecoPreference: explicit.ecoPreference || detectedEco,
    mustHaveItems: Array.isArray(explicit.mustHaveItems)
      ? explicit.mustHaveItems.filter(Boolean)
      : [],
  };
}

function scoreProductForCriteria(product, criteria, mode = 'Balanced') {
  let score = 0;
  const occLower = (criteria.occasion || '').toLowerCase();
  const productOccs = (product.occasions || []).map((o) => o.toLowerCase());
  if (occLower && occLower !== 'corporate gifting') {
    if (productOccs.some((o) => o.includes(occLower) || occLower.includes(o))) {
      score += 35;
    }
  }

  if (criteria.categories?.length > 0 && criteria.categories.includes(product.category)) {
    score += 25;
  }

  if (criteria.prompt) {
    const words = criteria.prompt.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
    const hay = `${product.name} ${product.description} ${(product.tags || []).join(' ')}`.toLowerCase();
    for (const w of words) {
      if (hay.includes(w)) score += 8;
    }
  }

  if (mode === 'Most Sustainable') {
    score += (product.ecoScore || 0) * 0.9;
  } else if (mode === 'Budget') {
    score += Math.max(0, 40 - product.price / 30) + (product.ecoScore || 0) * 0.2;
  } else {
    score += (product.ecoScore || 0) * 0.45 + 15;
  }

  return score;
}

function buildSingleTierBundle({
  tier,
  products,
  packagingOptions,
  criteria,
  targetFillRatio,
  preferredPkgId,
}) {
  const pkg = getPackagingOption(preferredPkgId);
  const maxProductSpend = Math.max(0, criteria.budgetPerHamper - pkg.pricePerHamper);
  const targetSpend = maxProductSpend * targetFillRatio;

  const mustSet = new Set((criteria.mustHaveItems || []).map(String));
  const selected = [];
  const usedIds = new Set();
  const usedCategories = new Set();

  let currentSpend = 0;

  // Include must-have items first
  for (const p of products) {
    if (mustSet.has(String(p._id))) {
      selected.push({
        product: p,
        quantity: 1,
        reason: 'Requested as a must-have item for this campaign.',
      });
      usedIds.add(String(p._id));
      usedCategories.add(p.category);
      currentSpend += p.price;
    }
  }

  const ranked = [...products]
    .filter((p) => !usedIds.has(String(p._id)))
    .sort((a, b) => scoreProductForCriteria(b, criteria, tier) - scoreProductForCriteria(a, criteria, tier));

  // First pass: diversify categories up to 5 items within targetSpend
  for (const p of ranked) {
    if (selected.length >= 6) break;
    if (currentSpend + p.price > maxProductSpend) continue;
    if (usedCategories.has(p.category) && selected.length < 4) continue;
    if (currentSpend >= targetSpend && selected.length >= 3) break;

    selected.push({
      product: p,
      quantity: 1,
      reason:
        tier === 'Most Sustainable'
          ? `High Eco Score (${p.ecoScore}/100) suited for ${criteria.occasion}.`
          : tier === 'Budget'
          ? `Strong value at ₹${p.price} with ${p.category} utility.`
          : `Well-balanced ${p.category} pick matching ${criteria.occasion}.`,
    });
    usedIds.add(String(p._id));
    usedCategories.add(p.category);
    currentSpend += p.price;
  }

  // Second pass: top up if under 3 items and budget allows
  for (const p of ranked) {
    if (selected.length >= 5) break;
    if (usedIds.has(String(p._id))) continue;
    if (currentSpend + p.price <= maxProductSpend) {
      selected.push({
        product: p,
        quantity: 1,
        reason: `Complements the ${criteria.occasion} hamper within budget.`,
      });
      usedIds.add(String(p._id));
      currentSpend += p.price;
    }
  }

  if (selected.length === 0) {
    return null;
  }

  const optimized = optimizeOptionToBudget({
    items: selected,
    packagingOption: pkg,
    packagingOptions,
    budgetPerHamper: criteria.budgetPerHamper,
    eligibleProducts: products,
    hamperCount: criteria.quantity,
    mustHaveIds: criteria.mustHaveItems,
  });

  if (!optimized.fitsBudget) {
    return null;
  }

  const tierTitles = {
    Budget: `Value ${criteria.occasion} Saver Box`,
    Balanced: `Signature ${criteria.occasion} Hamper`,
    'Most Sustainable': `Eco-First ${criteria.occasion} Collection`,
  };

  return {
    tier,
    title: tierTitles[tier] || `${tier} Hamper`,
    summary:
      tier === 'Budget'
        ? 'Cost-efficient selection leaving healthy margin below your target budget.'
        : tier === 'Most Sustainable'
        ? 'Maximizes Eco Score with recycled, biodegradable, and plastic-free picks.'
        : 'Best blend of festive/corporate appeal, category variety, and sustainability.',
    ...optimized,
  };
}

export function buildRuleBasedOptions({ products, packagingOptions, criteria }) {
  const configs = [
    { tier: 'Budget', targetFillRatio: 0.78, preferredPkgId: 'recycled-mailer' },
    { tier: 'Balanced', targetFillRatio: 0.94, preferredPkgId: 'kraft-eco-box' },
    { tier: 'Most Sustainable', targetFillRatio: 0.97, preferredPkgId: 'jute-bamboo-hamper' },
  ];

  const options = [];
  for (const cfg of configs) {
    const built = buildSingleTierBundle({
      tier: cfg.tier,
      products,
      packagingOptions,
      criteria,
      targetFillRatio: cfg.targetFillRatio,
      preferredPkgId: cfg.preferredPkgId,
    });
    if (built) options.push(built);
  }
  return options;
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tier: { type: Type.STRING },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          packagingId: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productId: { type: Type.STRING },
                quantity: { type: Type.INTEGER },
                reason: { type: Type.STRING },
              },
              required: ['productId', 'quantity', 'reason'],
            },
          },
        },
        required: ['tier', 'title', 'summary', 'packagingId', 'items'],
      },
    },
  },
  required: ['options'],
};

function hasUsableGeminiKey() {
  const key = (env.geminiApiKey || '').trim();
  return Boolean(key && !key.startsWith('your_') && key.length > 15);
}

async function callGeminiForHampers(products, packagingOptions, criteria) {
  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });

  const catalogSlice = products.slice(0, 46).map((p) => ({
    id: String(p._id),
    name: p.name,
    category: p.category,
    price: p.price,
    ecoScore: p.ecoScore,
    stock: p.stock,
    occasions: p.occasions,
  }));

  const pkgSlice = packagingOptions.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    pricePerHamper: pkg.pricePerHamper,
  }));

  const promptText = `You are a B2B corporate gifting curator in India.
Create up to 3 gift hamper options using ONLY product IDs from the provided catalog and packaging IDs from the packaging list:
1. tier: "Budget" (cost-effective, well under budget)
2. tier: "Balanced" (diverse categories, great value near budget)
3. tier: "Most Sustainable" (highest ecoScore items)

Requirements:
- Occasion: ${criteria.occasion}
- Target budget per hamper (products + packaging ONLY, before GST/delivery): INR ${criteria.budgetPerHamper}
- Order quantity: ${criteria.quantity} hampers (do not exceed stock / quantity)
- Preferred categories: ${criteria.categories.length ? criteria.categories.join(', ') : 'Any'}
- Eco preference: ${criteria.ecoPreference}
- Must-have product IDs: ${criteria.mustHaveItems.length ? criteria.mustHaveItems.join(', ') : 'None'}
- User request: "${criteria.prompt || 'Curate corporate gift hampers'}"

Catalog:
${JSON.stringify(catalogSlice)}

Packaging options:
${JSON.stringify(pkgSlice)}

Return strict JSON matching the schema with only productId, quantity (>=1), and a short reason for each item.`;

  const response = await ai.models.generateContent({
    model: env.geminiModel || 'gemini-3.8-flash',
    contents: promptText,
    config: {
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.4,
    },
  });

  const text = response?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return JSON.parse(text);
}

export async function recommendHampers(input) {
  const criteria = parsePromptIntent(input.prompt, input);
  const packagingOptions = PRICING_CONFIG.packagingOptions;

  // Query real in-stock products capable of fulfilling requested hamper quantity
  const query = {
    isActive: true,
    stock: { $gte: criteria.quantity },
    minOrderQty: { $lte: criteria.quantity },
  };
  if (criteria.categories.length > 0 && criteria.mustHaveItems.length === 0) {
    // Prefer matching categories, but keep full eligible set if category filter leaves < 2 items
    const catProducts = await Product.find({
      ...query,
      category: { $in: criteria.categories },
    }).lean();
    if (catProducts.length >= 2) {
      var eligibleProducts = catProducts;
    } else {
      var eligibleProducts = await Product.find(query).lean();
    }
  } else {
    var eligibleProducts = await Product.find(query).lean();
  }

  const minimumBudgetNeeded = computeMinimumBudget(
    eligibleProducts,
    packagingOptions,
    criteria.mustHaveItems
  );

  if (eligibleProducts.length === 0 || minimumBudgetNeeded === null) {
    return {
      source: 'rule-based',
      sourceLabel: 'Rule-based suggestion',
      fallbackReason: 'Insufficient inventory for the requested quantity or must-have items.',
      parsedCriteria: criteria,
      fitsBudget: false,
      minimumBudgetNeeded: null,
      message: `No valid product combination has enough stock/MOQ for ${criteria.quantity} hampers.`,
      options: [],
    };
  }

  if (criteria.budgetPerHamper < minimumBudgetNeeded) {
    return {
      source: 'rule-based',
      sourceLabel: 'Rule-based suggestion',
      fallbackReason: 'Requested budget is below the minimum feasible cost.',
      parsedCriteria: criteria,
      fitsBudget: false,
      minimumBudgetNeeded,
      message: `No valid combination fits ₹${criteria.budgetPerHamper} per hamper (products + packaging). Minimum budget needed is ₹${minimumBudgetNeeded} per hamper.`,
      options: [],
    };
  }

  let source = 'rule-based';
  let sourceLabel = 'Rule-based suggestion';
  let fallbackReason = '';
  let finalOptions = [];

  if (hasUsableGeminiKey()) {
    try {
      const geminiJson = await callGeminiForHampers(eligibleProducts, packagingOptions, criteria);
      const productMap = new Map(eligibleProducts.map((p) => [String(p._id), p]));

      const validatedOptions = [];
      for (const opt of geminiJson.options || []) {
        const pkg = getPackagingOption(opt.packagingId);
        const validItems = [];
        const seenIds = new Set();

        for (const item of opt.items || []) {
          const prod = productMap.get(String(item.productId));
          if (!prod || seenIds.has(String(prod._id))) continue;
          const qty = Math.max(1, Math.min(10, Math.floor(Number(item.quantity) || 1)));
          if (prod.stock < qty * criteria.quantity) continue;
          seenIds.add(String(prod._id));
          validItems.push({
            product: prod,
            quantity: qty,
            reason: String(item.reason || 'AI-recommended match').slice(0, 200),
          });
        }

        // Ensure must-have items are included
        for (const mustId of criteria.mustHaveItems) {
          if (!seenIds.has(String(mustId)) && productMap.has(String(mustId))) {
            const mustProd = productMap.get(String(mustId));
            validItems.unshift({
              product: mustProd,
              quantity: 1,
              reason: 'Included per your must-have requirement.',
            });
            seenIds.add(String(mustId));
          }
        }

        if (validItems.length === 0) continue;

        const optimized = optimizeOptionToBudget({
          items: validItems,
          packagingOption: pkg,
          packagingOptions,
          budgetPerHamper: criteria.budgetPerHamper,
          eligibleProducts,
          hamperCount: criteria.quantity,
          mustHaveIds: criteria.mustHaveItems,
        });

        if (optimized.fitsBudget) {
          validatedOptions.push({
            tier: ['Budget', 'Balanced', 'Most Sustainable'].includes(opt.tier)
              ? opt.tier
              : 'Balanced',
            title: String(opt.title || `${criteria.occasion} AI Hamper`).slice(0, 100),
            summary: String(opt.summary || 'Curated by Gemini AI and verified against inventory.').slice(
              0,
              220
            ),
            ...optimized,
          });
        }
      }

      if (validatedOptions.length > 0) {
        source = 'gemini';
        sourceLabel = `AI Curated (${env.geminiModel})`;
        finalOptions = validatedOptions.slice(0, 3);
      } else {
        fallbackReason = 'AI output failed product/budget validation; switched to rule-based recommender.';
      }
    } catch (err) {
      fallbackReason = `Gemini unavailable (${err.message}); using rule-based recommender.`;
    }
  } else {
    fallbackReason = 'Gemini API key not configured; using deterministic rule-based recommender.';
  }

  if (finalOptions.length === 0) {
    source = 'rule-based';
    sourceLabel = 'Rule-based suggestion';
    finalOptions = buildRuleBasedOptions({
      products: eligibleProducts,
      packagingOptions,
      criteria,
    });
  }

  if (finalOptions.length === 0) {
    return {
      source,
      sourceLabel,
      fallbackReason,
      parsedCriteria: criteria,
      fitsBudget: false,
      minimumBudgetNeeded,
      message: `No valid combination fits ₹${criteria.budgetPerHamper} per hamper. Minimum budget needed is ₹${minimumBudgetNeeded} per hamper.`,
      options: [],
    };
  }

  return {
    source,
    sourceLabel,
    fallbackReason,
    parsedCriteria: criteria,
    fitsBudget: true,
    minimumBudgetNeeded,
    budgetDefinition: 'Products + packaging per hamper, before GST and delivery.',
    options: finalOptions,
  };
}
