/**
 * ILLUSTRATIVE B2B PRICING & TAX CONFIGURATION
 * ---------------------------------------------------------------------------
 * All rates, discounts, packaging fees, branding charges, and delivery slabs
 * below are illustrative sample values for demo and quotation calculation.
 * Keeping them centralized here allows straightforward business updates.
 */
export const PRICING_CONFIG = {
  ratesVersion: '2026-v1-illustrative',
  isIllustrative: true,
  illustrativeNotice:
    'All packaging, branding, discount, GST, and delivery rates are illustrative sample figures.',

  quotationValidityDays: 15,
  minOrderLeadDays: 7,

  packagingOptions: [
    {
      id: 'recycled-mailer',
      name: 'Recycled Kraft Mailer Box',
      description: 'Sturdy FSC-style corrugated kraft mailer with shredded paper filler.',
      pricePerHamper: 45,
      gstRate: 18,
      ecoFriendly: true,
      accentColor: '#8B6F47',
    },
    {
      id: 'kraft-eco-box',
      name: 'Signature Deep-Green Kraft Gift Box',
      description: 'Matte forest-green rigid kraft box with gold ribbon and belly band.',
      pricePerHamper: 75,
      gstRate: 18,
      ecoFriendly: true,
      accentColor: '#143D2B',
    },
    {
      id: 'magnetic-luxury',
      name: 'Executive Magnetic Rigid Box',
      description: 'Premium keepsake magnetic closure box with custom foam/pulp insert.',
      pricePerHamper: 140,
      gstRate: 18,
      ecoFriendly: false,
      accentColor: '#1E293B',
    },
    {
      id: 'jute-bamboo-hamper',
      name: 'Artisan Jute & Bamboo Basket',
      description: 'Reusable handwoven jute-bamboo tray wrapped in biodegradable cloth.',
      pricePerHamper: 180,
      gstRate: 12,
      ecoFriendly: true,
      accentColor: '#C89B3C',
    },
  ],

  branding: {
    customBrandingChargePerHamper: 35, // Applied when company logo or custom card print is requested
    gstRate: 18,
    description: 'Custom logo foil/sticker branding & personalized greeting card print',
  },

  bulkDiscounts: [
    { minQuantity: 500, discountPercent: 10, label: '10% Bulk Discount (500+ hampers)' },
    { minQuantity: 100, discountPercent: 5, label: '5% Bulk Discount (100+ hampers)' },
  ],

  deliverySlabs: [
    { minTaxableOrderValue: 250000, charge: 0, label: 'Complimentary Pan-India Freight (₹2,50,000+)' },
    { minTaxableOrderValue: 100000, charge: 2500, label: 'Standard Corporate Freight' },
    { minTaxableOrderValue: 0, charge: 1500, label: 'Standard Parcel Dispatch' },
  ],
  deliveryGstRate: 18,
};

export function getPackagingOption(optionId) {
  return (
    PRICING_CONFIG.packagingOptions.find((opt) => opt.id === optionId) ||
    PRICING_CONFIG.packagingOptions[1]
  );
}
