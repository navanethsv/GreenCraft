import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FONT_REGULAR = path.resolve(
  __dirname,
  '../../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf'
);
const FONT_BOLD = path.resolve(
  __dirname,
  '../../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'
);

const HAS_DEJAVU = fs.existsSync(FONT_REGULAR) && fs.existsSync(FONT_BOLD);

function money(val) {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);
  return HAS_DEJAVU ? `₹${formatted}` : `INR ${formatted}`;
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function streamQuotationPdf(quotation, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });

  if (HAS_DEJAVU) {
    doc.registerFont('Regular', FONT_REGULAR);
    doc.registerFont('Bold', FONT_BOLD);
  } else {
    doc.registerFont('Regular', 'Helvetica');
    doc.registerFont('Bold', 'Helvetica-Bold');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${quotation.quotationNumber}.pdf"`
  );

  doc.pipe(res);

  const GREEN = '#143D2B';
  const GOLD = '#C89B3C';
  const CREAM = '#FAF8F3';
  const MUTED = '#4B5563';

  // Header Banner
  doc.rect(0, 0, doc.page.width, 92).fill(GREEN);
  doc
    .font('Bold')
    .fontSize(20)
    .fillColor('#FAF8F3')
    .text('GreenCraft B2B Corporate Gifting', 40, 26);
  doc
    .font('Regular')
    .fontSize(9.5)
    .fillColor('#E8D5A3')
    .text('Sustainable Enterprise Hampers · GST Compliant Quotation', 40, 54);

  doc
    .font('Bold')
    .fontSize(13)
    .fillColor('#FAF8F3')
    .text('QUOTATION', 400, 26, { align: 'right', width: 155 });
  doc
    .font('Regular')
    .fontSize(9.5)
    .fillColor('#E8D5A3')
    .text(quotation.quotationNumber, 400, 46, { align: 'right', width: 155 });

  // Meta & Client Boxes
  let y = 110;
  doc.roundedRect(40, y, 250, 96, 6).fillAndStroke(CREAM, '#D1D5DB');
  doc.font('Bold').fontSize(9).fillColor(GREEN).text('PREPARED FOR', 52, y + 10);
  doc.font('Bold').fontSize(10.5).fillColor('#111827').text(quotation.companyName, 52, y + 25, {
    width: 226,
  });
  doc
    .font('Regular')
    .fontSize(8.5)
    .fillColor(MUTED)
    .text(`Attn: ${quotation.contactPerson}`, 52, y + 43)
    .text(`Email: ${quotation.email}`, 52, y + 56)
    .text(`Phone: ${quotation.phone}`, 52, y + 69)
    .text(`GSTIN: ${quotation.gstin || 'Not Provided'}`, 52, y + 82);

  doc.roundedRect(305, y, 250, 96, 6).fillAndStroke(CREAM, '#D1D5DB');
  doc.font('Bold').fontSize(9).fillColor(GREEN).text('QUOTATION DETAILS', 317, y + 10);
  doc
    .font('Regular')
    .fontSize(8.5)
    .fillColor('#111827')
    .text(`Issue Date: ${fmtDate(quotation.createdAt)}`, 317, y + 27)
    .text(`Valid Until (15 Days): ${fmtDate(quotation.validUntil)}`, 317, y + 41)
    .text(`Hamper: ${quotation.hamperName}`, 317, y + 55, { width: 226 })
    .text(`Quantity: ${quotation.quantity} Hampers`, 317, y + 69)
    .text(`Eco Score: ${quotation.hamperEcoScore}/100 · Payment: Offline PO`, 317, y + 82);

  y = 224;

  // Table Header
  doc.rect(40, y, 515, 22).fill(GREEN);
  doc.font('Bold').fontSize(8).fillColor('#FAF8F3');
  doc.text('#', 48, y + 7, { width: 18 });
  doc.text('Item / Service', 68, y + 7, { width: 175 });
  doc.text('Qty/Box', 248, y + 7, { width: 42, align: 'right' });
  doc.text('Total Qty', 295, y + 7, { width: 48, align: 'right' });
  doc.text('Unit Rate', 348, y + 7, { width: 65, align: 'right' });
  doc.text('GST %', 418, y + 7, { width: 35, align: 'right' });
  doc.text('Amount', 458, y + 7, { width: 90, align: 'right' });

  y += 24;

  const rows = quotation.itemsSnapshot.map((item, idx) => ({
    idx: idx + 1,
    name: `${item.name} (${item.category})`,
    perBox: item.quantityPerHamper,
    totalQty: item.totalUnits,
    unitRate: item.unitPrice,
    gstRate: item.gstRate,
    amount: item.lineTaxableAmount,
  }));

  rows.push({
    idx: rows.length + 1,
    name: `Packaging: ${quotation.packagingSnapshot.name}`,
    perBox: 1,
    totalQty: quotation.quantity,
    unitRate: quotation.packagingSnapshot.pricePerHamper,
    gstRate: quotation.packagingSnapshot.gstRate,
    amount: quotation.packagingSnapshot.totalAmount,
  });

  if (quotation.brandingSnapshot?.enabled) {
    rows.push({
      idx: rows.length + 1,
      name: 'Custom Branding & Greeting Card Print',
      perBox: 1,
      totalQty: quotation.quantity,
      unitRate: quotation.brandingSnapshot.chargePerHamper,
      gstRate: quotation.brandingSnapshot.gstRate,
      amount: quotation.brandingSnapshot.totalAmount,
    });
  }

  rows.forEach((row, index) => {
    if (y > 700) {
      doc.addPage();
      y = 40;
    }
    if (index % 2 === 1) {
      doc.rect(40, y - 2, 515, 20).fill('#F9FAFB');
    }
    doc.font('Regular').fontSize(8).fillColor('#111827');
    doc.text(String(row.idx), 48, y + 3, { width: 18 });
    doc.text(row.name, 68, y + 3, { width: 175, ellipsis: true });
    doc.text(String(row.perBox), 248, y + 3, { width: 42, align: 'right' });
    doc.text(String(row.totalQty), 295, y + 3, { width: 48, align: 'right' });
    doc.text(money(row.unitRate), 348, y + 3, { width: 65, align: 'right' });
    doc.text(`${row.gstRate}%`, 418, y + 3, { width: 35, align: 'right' });
    doc.text(money(row.amount), 458, y + 3, { width: 90, align: 'right' });
    y += 20;
  });

  // Totals Summary Box
  if (y > 580) {
    doc.addPage();
    y = 40;
  }
  y += 12;
  const p = quotation.pricingBreakdown;
  const summaryRows = [
    ['Products Subtotal', money(p.productsSubtotal)],
    ['Packaging Total', money(p.packagingTotal)],
    ['Branding & Card Print', money(p.brandingTotal)],
  ];
  if (p.discountAmount > 0) {
    summaryRows.push([`Bulk Discount (${p.discountPercent}%)`, `- ${money(p.discountAmount)}`]);
  }
  summaryRows.push(['Taxable Subtotal', money(p.taxableSubtotal)]);
  summaryRows.push([
    `Delivery (${p.deliveryLabel || 'Freight'})`,
    p.deliveryCharge === 0 ? 'Complimentary' : money(p.deliveryCharge),
  ]);
  (p.gstBreakdownByRate || []).forEach((g) => {
    summaryRows.push([`GST @ ${g.rate}%`, money(g.gstAmount)]);
  });

  const boxHeight = summaryRows.length * 16 + 38;
  doc.roundedRect(295, y, 260, boxHeight, 6).fillAndStroke(CREAM, GOLD);

  let sy = y + 10;
  summaryRows.forEach(([label, val]) => {
    doc.font('Regular').fontSize(8.5).fillColor(MUTED).text(label, 307, sy, { width: 145 });
    doc
      .font('Bold')
      .fontSize(8.5)
      .fillColor('#111827')
      .text(val, 452, sy, { width: 92, align: 'right' });
    sy += 16;
  });

  doc
    .moveTo(307, sy + 2)
    .lineTo(543, sy + 2)
    .strokeColor(GOLD)
    .stroke();
  sy += 8;
  doc.font('Bold').fontSize(10.5).fillColor(GREEN).text('GRAND TOTAL', 307, sy, { width: 120 });
  doc
    .font('Bold')
    .fontSize(11)
    .fillColor(GREEN)
    .text(money(p.grandTotal), 425, sy, { width: 119, align: 'right' });

  // Footer Notice
  const footerY = Math.min(770, y + boxHeight + 22);
  doc
    .font('Regular')
    .fontSize(7.5)
    .fillColor(MUTED)
    .text(
      'Terms: Valid for 15 days from issue date. Payment: to be arranged offline via corporate PO / NEFT / RTGS. Illustrative B2B pricing rates & sample eco certifications apply.',
      40,
      footerY,
      { width: 515 }
    );

  doc.end();
}
