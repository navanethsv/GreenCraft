import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, ShoppingBag, Info, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import EcoScoreBadge from '../components/EcoScoreBadge';
import { formatDateIN, formatINR, formatINRExact } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function QuotationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quotation, setQuotation] = useState(null);
  const [illustrativeNotice, setIllustrativeNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/quotations/${id}`)
      .then(({ data }) => {
        if (active) {
          setQuotation(data.quotation);
          setIllustrativeNotice(data.illustrativeNotice || '');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownloadPdf = async () => {
    if (!quotation) return;
    setDownloading(true);
    try {
      const response = await api.get(`/quotations/${quotation._id}/pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${quotation.quotationNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${quotation.quotationNumber}.pdf`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse" />
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-[#143D2B]">Quotation Not Found</h2>
        <p className="text-sm text-[#143D2B]/70 mt-2">{error}</p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
        >
          Go to Dashboard
        </Link>
      </div>
    );
  }

  const p = quotation.pricingBreakdown;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B]/75 hover:text-[#143D2B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#143D2B] text-[#143D2B] text-sm font-semibold hover:bg-[#EFE9DA] disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Preparing PDF...' : 'Download PDF Quotation'}
          </button>

          {quotation.status !== 'Converted' ? (
            <button
              type="button"
              onClick={() => navigate(`/checkout/${quotation._id}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1F573E]"
            >
              <ShoppingBag className="w-4 h-4 text-[#C89B3C]" />
              Place Bulk Order
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-sm font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Converted to Order
            </span>
          )}
        </div>
      </div>

      {/* Quotation Document Card */}
      <div className="bg-white rounded-2xl border border-[#143D2B]/15 shadow-sm overflow-hidden">
        <div className="bg-[#143D2B] text-[#FAF8F3] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#E8D5A3] font-semibold">
              Official Corporate Quotation (Price Snapshot Locked)
            </p>
            <h1 className="text-2xl font-bold mt-1">{quotation.quotationNumber}</h1>
            <p className="text-xs text-[#FAF8F3]/75 mt-1">
              Issued {formatDateIN(quotation.createdAt)} · Valid for 15 days until{' '}
              <span className="font-semibold text-[#E8D5A3]">
                {formatDateIN(quotation.validUntil)}
              </span>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <EcoScoreBadge score={quotation.hamperEcoScore} size="lg" />
            <p className="text-xs text-[#E8D5A3] mt-2 font-semibold">
              {quotation.quantity} × {quotation.hamperName}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Buyer Details */}
          <div className="grid sm:grid-cols-2 gap-4 bg-[#FAF8F3] rounded-xl p-4 text-sm">
            <div>
              <p className="text-xs font-bold uppercase text-[#143D2B]/60">Prepared For</p>
              <p className="font-bold text-[#143D2B] mt-1">{quotation.companyName}</p>
              <p className="text-xs text-[#143D2B]/80">Attn: {quotation.contactPerson}</p>
              <p className="text-xs text-[#143D2B]/70">
                {quotation.email} · {quotation.phone}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase text-[#143D2B]/60">Tax & Payment Terms</p>
              <p className="text-xs text-[#143D2B] mt-1">
                GSTIN: <span className="font-semibold">{quotation.gstin || 'Not Provided'}</span>
              </p>
              <p className="text-xs text-[#143D2B]/75 mt-1">Payment: to be arranged offline</p>
              <p className="text-xs text-[#143D2B]/60 mt-1">Status: {quotation.status}</p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F3] border-b border-[#143D2B]/15 text-xs uppercase text-[#143D2B]/70">
                <tr>
                  <th className="py-2.5 px-3">Item / Service</th>
                  <th className="py-2.5 px-3 text-right">Qty / Box</th>
                  <th className="py-2.5 px-3 text-right">Total Units</th>
                  <th className="py-2.5 px-3 text-right">Unit Rate</th>
                  <th className="py-2.5 px-3 text-right">GST %</th>
                  <th className="py-2.5 px-3 text-right">Taxable Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#143D2B]/10 text-xs">
                {quotation.itemsSnapshot.map((item) => (
                  <tr key={item.productId}>
                    <td className="py-2.5 px-3 font-medium text-[#143D2B]">
                      {item.name}{' '}
                      <span className="text-[#143D2B]/55">({item.category})</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">{item.quantityPerHamper}</td>
                    <td className="py-2.5 px-3 text-right">{item.totalUnits}</td>
                    <td className="py-2.5 px-3 text-right">{formatINRExact(item.unitPrice)}</td>
                    <td className="py-2.5 px-3 text-right">{item.gstRate}%</td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      {formatINRExact(item.lineTaxableAmount)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2.5 px-3 font-medium text-[#143D2B]">
                    Packaging: {quotation.packagingSnapshot.name}
                  </td>
                  <td className="py-2.5 px-3 text-right">1</td>
                  <td className="py-2.5 px-3 text-right">{quotation.quantity}</td>
                  <td className="py-2.5 px-3 text-right">
                    {formatINRExact(quotation.packagingSnapshot.pricePerHamper)}
                  </td>
                  <td className="py-2.5 px-3 text-right">{quotation.packagingSnapshot.gstRate}%</td>
                  <td className="py-2.5 px-3 text-right font-semibold">
                    {formatINRExact(quotation.packagingSnapshot.totalAmount)}
                  </td>
                </tr>
                {quotation.brandingSnapshot?.enabled && (
                  <tr>
                    <td className="py-2.5 px-3 font-medium text-[#143D2B]">
                      Custom Branding & Greeting Card Print
                    </td>
                    <td className="py-2.5 px-3 text-right">1</td>
                    <td className="py-2.5 px-3 text-right">{quotation.quantity}</td>
                    <td className="py-2.5 px-3 text-right">
                      {formatINRExact(quotation.brandingSnapshot.chargePerHamper)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {quotation.brandingSnapshot.gstRate}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      {formatINRExact(quotation.brandingSnapshot.totalAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full max-w-sm rounded-xl bg-[#FAF8F3] border border-[#C89B3C]/30 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span>Products Subtotal</span>
                <span className="font-semibold">{formatINRExact(p.productsSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Packaging</span>
                <span className="font-semibold">{formatINRExact(p.packagingTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Branding</span>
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
              {(p.gstBreakdownByRate || []).map((g) => (
                <div key={g.rate} className="flex justify-between text-[#143D2B]/75">
                  <span>GST @ {g.rate}%</span>
                  <span>{formatINRExact(g.gstAmount)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-[#C89B3C]/40 text-base font-bold text-[#143D2B]">
                <span>Grand Total</span>
                <span>{formatINR(p.grandTotal)}</span>
              </div>
            </div>
          </div>

          {illustrativeNotice && (
            <div className="flex items-start gap-2 text-xs text-[#143D2B]/70 bg-[#EFE9DA] rounded-xl p-3">
              <Info className="w-4 h-4 text-[#997120] shrink-0 mt-0.5" />
              <span>{illustrativeNotice}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
