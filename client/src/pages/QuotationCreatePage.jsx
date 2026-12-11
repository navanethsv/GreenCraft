import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Info, Sparkles } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useHamperDraft } from '../context/HamperDraftContext';
import { useToast } from '../context/ToastContext';
import EcoScoreBadge from '../components/EcoScoreBadge';
import { formatINR, formatINRExact } from '../utils/formatters';

export default function QuotationCreatePage() {
  const { user } = useAuth();
  const { draft } = useHamperDraft();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    companyName: user?.companyName || '',
    contactPerson: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    gstin: user?.gstin || '',
    quantity: draft.suggestedQuantity || 100,
    includeBranding: Boolean(draft.logoUrl || draft.greetingCardMessage),
  });

  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!draft.items.length) return;
    let active = true;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const { data } = await api.post('/quotations/preview', {
          quantity: Math.max(1, Number(form.quantity) || 1),
          packagingOptionId: draft.packagingOptionId,
          hasLogo: Boolean(draft.logoUrl),
          greetingCardMessage: draft.greetingCardMessage || '',
          includeBranding: form.includeBranding,
          items: draft.items.map((i) => ({
            productId: i.product._id,
            quantity: i.quantity,
          })),
        });
        if (active) setPreview(data);
      } catch (err) {
        if (active) toast.error(err.message);
      } finally {
        if (active) setPreviewLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    draft.items,
    draft.packagingOptionId,
    draft.logoUrl,
    draft.greetingCardMessage,
    form.quantity,
    form.includeBranding,
    toast,
  ]);

  if (draft.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#143D2B]">No Hamper Selected</h1>
        <p className="text-sm text-[#143D2B]/70 mt-2">
          Build a custom hamper or pick a template before generating a quotation.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/builder"
            className="px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
          >
            Open Hamper Builder
          </Link>
          <Link
            to="/ai-assistant"
            className="px-5 py-2.5 rounded-xl border border-[#143D2B]/20 text-sm font-semibold text-[#143D2B]"
          >
            Ask AI Assistant
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/quotations', {
        hamperId: draft._id || null,
        hamperName: draft.name || 'Custom Corporate Hamper',
        companyName: form.companyName,
        contactPerson: form.contactPerson,
        email: form.email,
        phone: form.phone,
        gstin: form.gstin,
        quantity: Math.max(1, Number(form.quantity) || 1),
        packagingOptionId: draft.packagingOptionId,
        hasLogo: Boolean(draft.logoUrl),
        logoUrl: draft.logoUrl || '',
        greetingCardMessage: draft.greetingCardMessage || '',
        includeBranding: form.includeBranding,
        items: draft.items.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        })),
      });
      toast.success(`Quotation ${data.quotation.quotationNumber} issued!`);
      navigate(`/quotations/${data.quotation._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const p = preview?.pricingBreakdown;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/builder"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B]/75 hover:text-[#143D2B] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Hamper Builder
      </Link>

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#143D2B]">Generate Official B2B Quotation</h1>
        <p className="text-sm text-[#143D2B]/70 mt-1">
          Locks a 15-day price snapshot with itemized GST and bulk discounts.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white rounded-2xl border border-[#143D2B]/10 p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#143D2B]">Corporate Billing Details</h2>

          <div>
            <label className="block text-xs font-semibold mb-1">Company Name *</label>
            <input
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              placeholder="Acme Technologies Pvt Ltd"
              className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Contact Person *</label>
              <input
                required
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">GSTIN (Optional)</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                placeholder="27AABCU9603R1ZM"
                className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#143D2B]/10">
            <div>
              <label className="block text-xs font-semibold mb-1">Number of Hampers *</label>
              <input
                type="number"
                min="1"
                max="50000"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm font-bold"
              />
              <p className="text-[11px] text-[#143D2B]/65 mt-1">
                5% bulk discount on 100+ · 10% on 500+
              </p>
            </div>
            <div className="flex items-center pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.includeBranding}
                  onChange={(e) => setForm({ ...form, includeBranding: e.target.checked })}
                  className="accent-[#143D2B]"
                />
                Include Custom Logo & Card Branding
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || previewLoading}
            className="w-full py-3 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E] disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4 text-[#C89B3C]" />
            {submitting ? 'Generating Quotation...' : 'Issue Official Quotation'}
          </button>
        </form>

        {/* Right: Live Calculation Breakdown */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#143D2B]/10 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#143D2B]/10 pb-3">
            <div>
              <p className="text-xs uppercase font-bold text-[#997120]">Hamper Configuration</p>
              <h2 className="text-lg font-bold text-[#143D2B]">{draft.name}</h2>
            </div>
            {preview && <EcoScoreBadge score={preview.hamperEcoScore} size="lg" />}
          </div>

          {previewLoading && !p ? (
            <div className="py-10 text-center text-sm text-[#143D2B]/60">
              Calculating GST & bulk discounts...
            </div>
          ) : p ? (
            <div className="space-y-3 text-sm">
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {preview.itemsSnapshot.map((item) => (
                  <div
                    key={item.productId}
                    className="flex justify-between text-xs py-1 border-b border-[#143D2B]/5"
                  >
                    <span>
                      {item.quantityPerHamper}× {item.name}{' '}
                      <span className="text-[#143D2B]/55">
                        ({item.totalUnits} units @ {formatINR(item.unitPrice)}, GST {item.gstRate}%)
                      </span>
                    </span>
                    <span className="font-semibold">{formatINR(item.lineTaxableAmount)}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#FAF8F3] p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Products Subtotal</span>
                  <span className="font-semibold">{formatINRExact(p.productsSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Packaging ({preview.packagingSnapshot.name})</span>
                  <span className="font-semibold">{formatINRExact(p.packagingTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Branding & Card Print</span>
                  <span className="font-semibold">{formatINRExact(p.brandingTotal)}</span>
                </div>
                {p.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Bulk Discount ({p.discountPercent}%)</span>
                    <span>- {formatINRExact(p.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#143D2B]/10 font-semibold">
                  <span>Taxable Subtotal</span>
                  <span>{formatINRExact(p.taxableSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery ({p.deliveryLabel})</span>
                  <span className="font-semibold">
                    {p.deliveryCharge === 0 ? 'Complimentary' : formatINRExact(p.deliveryCharge)}
                  </span>
                </div>
                {p.gstBreakdownByRate.map((g) => (
                  <div key={g.rate} className="flex justify-between text-[#143D2B]/75">
                    <span>GST @ {g.rate}%</span>
                    <span>{formatINRExact(g.gstAmount)}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-[#143D2B]/15 text-base font-bold text-[#143D2B]">
                  <span>Grand Total (All-Inclusive)</span>
                  <span>{formatINR(p.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#143D2B]/65">
                  <span>Effective Per-Hamper (Pre-Tax / All-Inclusive)</span>
                  <span>
                    {formatINR(p.perHamperPreTax)} / {formatINR(p.perHamperAllInclusive)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-[#143D2B]/70 bg-[#EFE9DA] rounded-xl p-3">
                <Info className="w-4 h-4 text-[#997120] shrink-0 mt-0.5" />
                <span>{preview.illustrativeNotice}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
