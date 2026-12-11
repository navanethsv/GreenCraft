/**
 * Deterministic Eco Score Calculator (0–100)
 * Computed purely by server/client code from product sustainability attributes (never by AI).
 * Certifications are explicitly labeled as sample data in the UI.
 */

export const ECO_WEIGHTS = {
  recycledContentMax: 30,
  reusable: 25,
  biodegradable: 20,
  plasticFreePackaging: 15,
  certificationsMax: 10,
  perCertification: 5,
};

export function calculateProductEcoScore(sustainability = {}) {
  const recycledPct = Math.min(
    100,
    Math.max(0, Number(sustainability.recycledContentPercent) || 0)
  );
  const recycledPoints = Number(((recycledPct / 100) * ECO_WEIGHTS.recycledContentMax).toFixed(1));
  const reusablePoints = sustainability.reusable ? ECO_WEIGHTS.reusable : 0;
  const biodegradablePoints = sustainability.biodegradable ? ECO_WEIGHTS.biodegradable : 0;
  const plasticFreePoints = sustainability.plasticFreePackaging
    ? ECO_WEIGHTS.plasticFreePackaging
    : 0;
  const certs = Array.isArray(sustainability.certifications)
    ? sustainability.certifications.filter(Boolean)
    : [];
  const certificationPoints = Math.min(
    ECO_WEIGHTS.certificationsMax,
    certs.length * ECO_WEIGHTS.perCertification
  );

  const rawTotal =
    recycledPoints +
    reusablePoints +
    biodegradablePoints +
    plasticFreePoints +
    certificationPoints;

  const score = Math.min(100, Math.max(0, Math.round(rawTotal)));

  return {
    score,
    breakdown: {
      recycledContent: {
        percent: recycledPct,
        points: recycledPoints,
        max: ECO_WEIGHTS.recycledContentMax,
      },
      reusable: {
        value: Boolean(sustainability.reusable),
        points: reusablePoints,
        max: ECO_WEIGHTS.reusable,
      },
      biodegradable: {
        value: Boolean(sustainability.biodegradable),
        points: biodegradablePoints,
        max: ECO_WEIGHTS.biodegradable,
      },
      plasticFreePackaging: {
        value: Boolean(sustainability.plasticFreePackaging),
        points: plasticFreePoints,
        max: ECO_WEIGHTS.plasticFreePackaging,
      },
      certifications: {
        items: certs,
        isSampleData: true,
        points: certificationPoints,
        max: ECO_WEIGHTS.certificationsMax,
      },
    },
  };
}

/**
 * Calculates a hamper's Eco Score as the average of its items' eco scores
 * (weighted by item quantity in the hamper).
 */
export function calculateHamperEcoScore(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      score: 0,
      totalUnits: 0,
      itemScores: [],
      method: 'Average across hamper items (0 items)',
    };
  }

  let weightedSum = 0;
  let totalUnits = 0;
  const itemScores = [];

  for (const entry of items) {
    const prod = entry.product || entry;
    const qty = Math.max(1, Number(entry.quantity) || 1);
    const result =
      typeof prod.ecoScore === 'number' && !prod.sustainability
        ? { score: prod.ecoScore, breakdown: null }
        : calculateProductEcoScore(prod.sustainability || {});

    weightedSum += result.score * qty;
    totalUnits += qty;
    itemScores.push({
      productId: prod._id || entry.productId,
      name: prod.name || 'Item',
      quantity: qty,
      ecoScore: result.score,
      breakdown: result.breakdown,
    });
  }

  const score = totalUnits > 0 ? Math.round(weightedSum / totalUnits) : 0;

  return {
    score,
    totalUnits,
    itemScores,
    method:
      'Quantity-weighted average of each item’s deterministic 0–100 Eco Score (certifications marked as sample data).',
  };
}
