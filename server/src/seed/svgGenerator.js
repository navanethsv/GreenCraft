import fs from 'fs';
import path from 'path';

const CATEGORY_PALETTE = {
  Drinkware: { bg: '#E8F3EE', accent: '#143D2B', secondary: '#C89B3C', shape: 'bottle' },
  'Tech & Desk': { bg: '#EEF2F0', accent: '#1B4D3E', secondary: '#D4AF37', shape: 'desk' },
  'Eco Stationery': { bg: '#F4F1E8', accent: '#23533A', secondary: '#B68A35', shape: 'notebook' },
  'Gourmet & Wellness': { bg: '#F8F3E6', accent: '#1D4B36', secondary: '#C89B3C', shape: 'jar' },
  'Bags & Apparel': { bg: '#EAEFE9', accent: '#143D2B', secondary: '#A98232', shape: 'tote' },
  'Festive & Decor': { bg: '#FBF3E0', accent: '#7A2E1D', secondary: '#C89B3C', shape: 'diya' },
};

function renderShape(shape, accent, secondary) {
  switch (shape) {
    case 'bottle':
      return `
        <rect x="92" y="42" width="36" height="14" rx="4" fill="${secondary}" />
        <rect x="84" y="58" width="52" height="114" rx="14" fill="${accent}" />
        <rect x="84" y="96" width="52" height="26" fill="${secondary}" opacity="0.9" />
        <circle cx="110" cy="109" r="7" fill="#FAF8F3" />
      `;
    case 'desk':
      return `
        <rect x="52" y="64" width="116" height="76" rx="12" fill="${accent}" />
        <rect x="64" y="76" width="92" height="44" rx="6" fill="#FAF8F3" opacity="0.92" />
        <circle cx="110" cy="98" r="14" fill="${secondary}" />
        <rect x="94" y="144" width="32" height="12" rx="4" fill="${secondary}" />
        <rect x="76" y="158" width="68" height="8" rx="4" fill="${accent}" />
      `;
    case 'notebook':
      return `
        <rect x="68" y="46" width="84" height="124" rx="10" fill="${accent}" />
        <rect x="68" y="46" width="16" height="124" rx="4" fill="${secondary}" />
        <rect x="96" y="74" width="42" height="18" rx="4" fill="#FAF8F3" />
        <line x1="96" y1="112" x2="138" y2="112" stroke="#FAF8F3" stroke-width="4" stroke-linecap="round" />
        <line x1="96" y1="128" x2="130" y2="128" stroke="#FAF8F3" stroke-width="4" stroke-linecap="round" />
      `;
    case 'jar':
      return `
        <rect x="82" y="52" width="56" height="14" rx="5" fill="${secondary}" />
        <rect x="70" y="68" width="80" height="96" rx="18" fill="${accent}" />
        <rect x="78" y="92" width="64" height="40" rx="8" fill="#FAF8F3" />
        <path d="M110 100 C118 100, 122 110, 110 122 C98 110, 102 100, 110 100 Z" fill="${secondary}" />
      `;
    case 'tote':
      return `
        <path d="M84 74 C84 44, 136 44, 136 74" fill="none" stroke="${secondary}" stroke-width="8" stroke-linecap="round" />
        <rect x="64" y="74" width="92" height="94" rx="12" fill="${accent}" />
        <circle cx="110" cy="120" r="18" fill="${secondary}" opacity="0.92" />
        <path d="M102 120 L110 110 L118 120 L110 130 Z" fill="#FAF8F3" />
      `;
    case 'diya':
    default:
      return `
        <path d="M110 46 C122 64, 122 80, 110 88 C98 80, 98 64, 110 46 Z" fill="${secondary}" />
        <path d="M54 114 Q110 166 166 114 Z" fill="${accent}" />
        <ellipse cx="110" cy="114" rx="56" ry="12" fill="${secondary}" opacity="0.88" />
        <circle cx="110" cy="146" r="6" fill="${secondary}" />
      `;
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateProductSvg({ slug, name, category, ecoScore }) {
  const palette = CATEGORY_PALETTE[category] || CATEGORY_PALETTE['Eco Stationery'];
  const shortLabel = name.length > 24 ? `${name.slice(0, 22)}…` : name;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="${escapeXml(name)}">
  <defs>
    <linearGradient id="g-${escapeXml(slug)}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bg}" />
      <stop offset="100%" stop-color="#FAF8F3" />
    </linearGradient>
  </defs>
  <rect width="220" height="220" rx="20" fill="url(#g-${escapeXml(slug)})" />
  <rect x="8" y="8" width="204" height="204" rx="16" fill="none" stroke="${palette.secondary}" stroke-opacity="0.35" stroke-width="1.5" />
  ${renderShape(palette.shape, palette.accent, palette.secondary)}
  <rect x="148" y="16" width="54" height="22" rx="11" fill="#143D2B" />
  <text x="175" y="31" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="700" fill="#FAF8F3" text-anchor="middle">ECO ${ecoScore}</text>
  <text x="110" y="196" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="600" fill="#143D2B" text-anchor="middle">${escapeXml(shortLabel)}</text>
</svg>`;
}

export function writeProductSvgFile(outputDir, productWithScore) {
  fs.mkdirSync(outputDir, { recursive: true });
  const filePath = path.join(outputDir, `${productWithScore.slug}.svg`);
  const svgContent = generateProductSvg(productWithScore);
  fs.writeFileSync(filePath, svgContent, 'utf8');
  return `/images/products/${productWithScore.slug}.svg`;
}
