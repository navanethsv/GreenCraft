/**
 * Pure deterministic Budget Optimizer & Minimum Budget Calculator.
 * Budget is strictly defined as: (sum of product prices * qty) + packaging pricePerHamper,
 * BEFORE GST and delivery charges.
 */

export function calculateOptionTotals(items, packagingOption) {
  const productsSubtotal = items.reduce(
    (sum, entry) => sum + Number(entry.product.price) * Number(entry.quantity),
    0
  );
  const packagingCost = Number(packagingOption?.pricePerHamper || 0);
  const perHamperPrice = productsSubtotal + packagingCost;

  let ecoWeightedSum = 0;
  let totalUnits = 0;
  for (const entry of items) {
    const qty = Number(entry.quantity) || 1;
    ecoWeightedSum += (Number(entry.product.ecoScore) || 0) * qty;
    totalUnits += qty;
  }
  const ecoScore = totalUnits > 0 ? Math.round(ecoWeightedSum / totalUnits) : 0;

  return {
    productsSubtotal,
    packagingCost,
    perHamperPrice,
    ecoScore,
  };
}

export function computeMinimumBudget(eligibleProducts = [], packagingOptions = [], mustHaveIds = []) {
  if (!eligibleProducts.length || !packagingOptions.length) {
    return null;
  }
  const sortedPkg = [...packagingOptions].sort((a, b) => a.pricePerHamper - b.pricePerHamper);
  const cheapestPkg = sortedPkg[0];

  const mustSet = new Set((mustHaveIds || []).map(String));
  const mustProducts = eligibleProducts.filter((p) => mustSet.has(String(p._id)));

  if (mustSet.size > 0 && mustProducts.length < mustSet.size) {
    return null; // Some must-have product doesn't have enough stock/MOQ
  }

  if (mustProducts.length > 0) {
    const mustSum = mustProducts.reduce((sum, p) => sum + Number(p.price), 0);
    return mustSum + cheapestPkg.pricePerHamper;
  }

  const sortedProducts = [...eligibleProducts].sort((a, b) => a.price - b.price);
  return Number(sortedProducts[0].price) + cheapestPkg.pricePerHamper;
}

export function optimizeOptionToBudget({
  items,
  packagingOption,
  packagingOptions = [],
  budgetPerHamper,
  eligibleProducts = [],
  hamperCount = 1,
  mustHaveIds = [],
}) {
  const mustSet = new Set((mustHaveIds || []).map(String));
  let workingItems = items.map((entry) => ({
    product: entry.product,
    quantity: Math.max(1, Number(entry.quantity) || 1),
    reason: entry.reason || 'Selected for corporate gifting fit',
  }));
  let workingPkg = packagingOption;

  const initialTotals = calculateOptionTotals(workingItems, workingPkg);
  if (initialTotals.perHamperPrice <= budgetPerHamper) {
    return {
      items: workingItems,
      packaging: workingPkg,
      ...initialTotals,
      fitsBudget: true,
      budgetOptimized: false,
      optimizationNote: '',
    };
  }

  const adjustments = [];

  // Step 1: Reduce quantities > 1 on non-must-have items first, then all items
  for (const entry of workingItems) {
    if (calculateOptionTotals(workingItems, workingPkg).perHamperPrice <= budgetPerHamper) break;
    if (!mustSet.has(String(entry.product._id)) && entry.quantity > 1) {
      while (
        entry.quantity > 1 &&
        calculateOptionTotals(workingItems, workingPkg).perHamperPrice > budgetPerHamper
      ) {
        entry.quantity -= 1;
      }
      adjustments.push(`reduced ${entry.product.name} qty`);
    }
  }

  // Step 2: Switch to cheaper packaging if still over budget
  if (
    calculateOptionTotals(workingItems, workingPkg).perHamperPrice > budgetPerHamper &&
    packagingOptions.length > 0
  ) {
    const cheaperPkgs = [...packagingOptions]
      .filter((p) => p.pricePerHamper < workingPkg.pricePerHamper)
      .sort((a, b) => b.pricePerHamper - a.pricePerHamper);

    for (const candidatePkg of cheaperPkgs) {
      workingPkg = candidatePkg;
      if (calculateOptionTotals(workingItems, workingPkg).perHamperPrice <= budgetPerHamper) {
        adjustments.push(`switched box to ${candidatePkg.name}`);
        break;
      }
    }
    if (calculateOptionTotals(workingItems, workingPkg).perHamperPrice > budgetPerHamper) {
      const cheapestPkg = [...packagingOptions].sort(
        (a, b) => a.pricePerHamper - b.pricePerHamper
      )[0];
      if (cheapestPkg && cheapestPkg.id !== workingPkg.id) {
        workingPkg = cheapestPkg;
        adjustments.push(`switched box to ${cheapestPkg.name}`);
      }
    }
  }

  // Step 3: Swap priciest non-must-have items for cheaper eligible items (or drop if needed while keeping >= 1 item)
  let guard = 0;
  while (
    calculateOptionTotals(workingItems, workingPkg).perHamperPrice > budgetPerHamper &&
    guard < 15
  ) {
    guard += 1;
    const removable = workingItems
      .filter((e) => !mustSet.has(String(e.product._id)))
      .sort((a, b) => b.product.price - a.product.price);

    if (removable.length === 0) break;
    const target = removable[0];
    const currentTotals = calculateOptionTotals(workingItems, workingPkg);
    const excess = currentTotals.perHamperPrice - budgetPerHamper;

    const usedIds = new Set(workingItems.map((i) => String(i.product._id)));
    const replacement = eligibleProducts
      .filter(
        (p) =>
          !usedIds.has(String(p._id)) &&
          p.stock >= hamperCount &&
          p.minOrderQty <= hamperCount &&
          p.price < target.product.price
      )
      .sort((a, b) => {
        const aSameCat = a.category === target.product.category ? 1 : 0;
        const bSameCat = b.category === target.product.category ? 1 : 0;
        if (aSameCat !== bSameCat) return bSameCat - aSameCat;
        const aFits = target.product.price - a.price >= excess ? 1 : 0;
        const bFits = target.product.price - b.price >= excess ? 1 : 0;
        if (aFits !== bFits) return bFits - aFits;
        return b.ecoScore - a.ecoScore;
      })[0];

    if (replacement && (workingItems.length === 1 || target.product.price - replacement.price >= excess * 0.5)) {
      workingItems = workingItems.map((i) =>
        String(i.product._id) === String(target.product._id)
          ? {
              product: replacement,
              quantity: 1,
              reason: `Budget-optimized swap for ${target.product.name}`,
            }
          : i
      );
      adjustments.push(`swapped ${target.product.name} with ${replacement.name}`);
    } else if (workingItems.length > 1) {
      workingItems = workingItems.filter(
        (i) => String(i.product._id) !== String(target.product._id)
      );
      adjustments.push(`removed ${target.product.name}`);
    } else {
      break;
    }
  }

  const finalTotals = calculateOptionTotals(workingItems, workingPkg);
  return {
    items: workingItems,
    packaging: workingPkg,
    ...finalTotals,
    fitsBudget: finalTotals.perHamperPrice <= budgetPerHamper,
    budgetOptimized: adjustments.length > 0,
    optimizationNote:
      adjustments.length > 0
        ? `Adjusted by server budget optimizer: ${adjustments.join(', ')}.`
        : '',
  };
}
