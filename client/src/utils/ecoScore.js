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

  return {
    score: Math.min(100, Math.max(0, Math.round(rawTotal))),
    breakdown: {
      recycledContent: { percent: recycledPct, points: recycledPoints, max: 30 },
      reusable: { value: Boolean(sustainability.reusable), points: reusablePoints, max: 25 },
      biodegradable: {
        value: Boolean(sustainability.biodegradable),
        points: biodegradablePoints,
        max: 20,
      },
      plasticFreePackaging: {
        value: Boolean(sustainability.plasticFreePackaging),
        points: plasticFreePoints,
        max: 15,
      },
      certifications: {
        items: certs,
        isSampleData: true,
        points: certificationPoints,
        max: 10,
      },
    },
  };
}

export function calculateHamperEcoScore(items = []) {
  if (!items.length) return { score: 0, totalUnits: 0, itemScores: [] };
  let weightedSum = 0;
  let totalUnits = 0;
  const itemScores = items.map((entry) => {
    const product = entry.product || entry;
    const qty = Math.max(1, Number(entry.quantity) || 1);
    const { score, breakdown } = product.sustainability
      ? calculateProductEcoScore(product.sustainability)
      : { score: Number(product.ecoScore) || 0, breakdown: null };
    weightedSum += score * qty;
    totalUnits += qty;
    return {
      productId: product._id,
      name: product.name,
      quantity: qty,
      ecoScore: score,
      breakdown,
    };
  });

  return {
    score: totalUnits > 0 ? Math.round(weightedSum / totalUnits) : 0,
    totalUnits,
    itemScores,
  };
}
