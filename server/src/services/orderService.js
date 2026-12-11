import { Product } from '../models/Product.js';
import { PRICING_CONFIG } from '../config/pricingConfig.js';

export function validateDeliveryDate(deliveryDateInput, nowDate = new Date()) {
  const parsed = new Date(deliveryDateInput);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, error: 'Please select a valid delivery date.' };
  }

  // Compare UTC date boundaries so a date exactly 7 calendar days ahead is valid
  const minDate = new Date(nowDate);
  minDate.setUTCHours(0, 0, 0, 0);
  minDate.setUTCDate(minDate.getUTCDate() + PRICING_CONFIG.minOrderLeadDays);

  const chosenDay = new Date(parsed);
  chosenDay.setUTCHours(0, 0, 0, 0);

  if (chosenDay < minDate) {
    return {
      valid: false,
      error: `Delivery date must be at least ${PRICING_CONFIG.minOrderLeadDays} days from today.`,
    };
  }
  return { valid: true, date: parsed };
}

export function validateAddressQuantities(addresses = [], expectedTotal) {
  if (!Array.isArray(addresses) || addresses.length === 0) {
    return { valid: false, error: 'At least one delivery address is required.' };
  }
  const sum = addresses.reduce((acc, addr) => acc + (Number(addr.quantity) || 0), 0);
  if (sum !== Number(expectedTotal)) {
    return {
      valid: false,
      error: `Delivery address quantities (${sum}) must add up to total hampers (${expectedTotal}).`,
    };
  }
  return { valid: true };
}

export async function deductStockSafely(itemsSnapshot = []) {
  const deducted = [];
  try {
    for (const item of itemsSnapshot) {
      const needed = Number(item.totalUnits) || 0;
      if (needed <= 0) continue;

      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          isActive: true,
          stock: { $gte: needed },
        },
        { $inc: { stock: -needed } },
        { new: true }
      );

      if (!updated) {
        const current = await Product.findById(item.productId).lean();
        const available = current ? current.stock : 0;
        const err = new Error(
          `Insufficient stock for "${item.name}". Required: ${needed}, Available: ${available}.`
        );
        err.statusCode = 400;
        throw err;
      }

      deducted.push({ productId: item.productId, quantity: needed });
    }
    return deducted;
  } catch (err) {
    // Compensate already-deducted items if any later item fails
    for (const entry of deducted) {
      await Product.updateOne(
        { _id: entry.productId },
        { $inc: { stock: entry.quantity } }
      ).catch(() => {});
    }
    throw err;
  }
}

export async function restoreStockSafely(itemsSnapshot = []) {
  for (const item of itemsSnapshot) {
    const qty = Number(item.totalUnits) || 0;
    if (qty <= 0) continue;
    await Product.updateOne({ _id: item.productId }, { $inc: { stock: qty } });
  }
}
