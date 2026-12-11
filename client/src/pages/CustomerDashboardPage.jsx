import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  FileText,
  Truck,
  Download,
  RotateCcw,
  Trash2,
  ExternalLink,
  Plus,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useHamperDraft } from '../context/HamperDraftContext';
import { useToast } from '../context/ToastContext';
import EcoScoreBadge from '../components/EcoScoreBadge';
import { formatDateIN, formatINR } from '../utils/formatters';

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const { loadHamper } = useHamperDraft();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [hampers, setHampers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, qtRes, hmpRes] = await Promise.all([
        api.get('/orders'),
        api.get('/quotations'),
        api.get('/hampers'),
      ]);
      setOrders(ordRes.data.orders || []);
      setQuotations(qtRes.data.quotations || []);
      setHampers(hmpRes.data.hampers || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDownloadPdf = async (q) => {
    try {
      const response = await api.get(`/quotations/${q._id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${q.quotationNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReorder = async (orderId) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/reorder`);
      const d = data.reorderDraft;
      loadHamper(
        {
          name: d.name,
          items: d.items,
          packaging: { optionId: d.packagingOptionId },
          greetingCardMessage: d.greetingCardMessage,
          logoUrl: d.logoUrl,
        },
        { preserveId: false, suggestedQuantity: d.suggestedQuantity }
      );
      toast.success('Loaded order into Hamper Builder!');
      navigate('/builder');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteHamper = async (id) => {
    try {
      await api.delete(`/hampers/${id}`);
      toast.info('Saved hamper deleted');
      setHampers((prev) => prev.filter((h) => h._id !== id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#143D2B]">Buyer Dashboard</h1>
          <p className="text-sm text-[#143D2B]/70 mt-1">
            Welcome, {user?.name} {user?.companyName ? `(${user.companyName})` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/ai-assistant"
            className="px-4 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-bold text-[#143D2B] hover:bg-[#EFE9DA]"
          >
            AI Assistant
          </Link>
          <Link
            to="/builder"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-bold hover:bg-[#1F573E]"
          >
            <Plus className="w-4 h-4 text-[#C89B3C]" />
            New Hamper
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Bulk Orders</p>
          <p className="text-3xl font-bold text-[#143D2B] mt-1">{orders.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Quotations</p>
          <p className="text-3xl font-bold text-[#143D2B] mt-1">{quotations.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5">
          <p className="text-xs font-semibold uppercase text-[#143D2B]/60">Saved Hampers</p>
          <p className="text-3xl font-bold text-[#143D2B] mt-1">{hampers.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-[#143D2B]/10 pb-3">
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: Truck },
          { id: 'quotations', label: `Quotations (${quotations.length})`, icon: FileText },
          { id: 'hampers', label: `Saved Hampers (${hampers.length})`, icon: Package },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === t.id
                ? 'bg-[#143D2B] text-[#FAF8F3]'
                : 'bg-white text-[#143D2B] border border-[#143D2B]/15'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-10 text-center text-sm text-[#143D2B]/60">
          Loading your corporate account...
        </div>
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-10 text-center">
            <p className="font-semibold text-[#143D2B]">No bulk orders yet</p>
            <p className="text-xs text-[#143D2B]/65 mt-1">
              Build a hamper, issue a quotation, and place your first bulk order.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <div
                key={o._id}
                className="bg-white rounded-2xl border border-[#143D2B]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#143D2B]">{o.orderNumber}</span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        o.status === 'Cancelled'
                          ? 'bg-red-100 text-red-800'
                          : o.status === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-[#EFE9DA] text-[#143D2B]'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#143D2B] mt-1">
                    {o.quantity} × {o.hamperName}
                  </p>
                  <p className="text-xs text-[#143D2B]/65 mt-0.5">
                    Delivery Target: {formatDateIN(o.deliveryDate)} · {o.paymentNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-lg font-bold text-[#143D2B] mr-2">
                    {formatINR(o.pricingBreakdown?.grandTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReorder(o._id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold hover:bg-[#EFE9DA]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reorder
                  </button>
                  <Link
                    to={`/orders/${o._id}`}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold hover:bg-[#1F573E]"
                  >
                    Track Order
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'quotations' ? (
        quotations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-10 text-center">
            <p className="font-semibold text-[#143D2B]">No quotations generated yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {quotations.map((q) => (
              <div
                key={q._id}
                className="bg-white rounded-2xl border border-[#143D2B]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#143D2B]">{q.quotationNumber}</span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EFE9DA] text-[#143D2B]">
                      {q.status}
                    </span>
                  </div>
                  <p className="text-sm font-medium mt-1">
                    {q.quantity} × {q.hamperName} ({q.companyName})
                  </p>
                  <p className="text-xs text-[#143D2B]/65 mt-0.5">
                    Issued {formatDateIN(q.createdAt)} · Valid until {formatDateIN(q.validUntil)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold text-[#143D2B] mr-2">
                    {formatINR(q.pricingBreakdown?.grandTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(q)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold hover:bg-[#EFE9DA]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <Link
                    to={`/quotations/${q._id}`}
                    className="px-4 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold"
                  >
                    View / Order
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : hampers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-10 text-center">
          <p className="font-semibold text-[#143D2B]">No saved hampers yet</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hampers.map((h) => (
            <div
              key={h._id}
              className="bg-white rounded-2xl border border-[#143D2B]/10 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-[#997120]">{h.occasion}</span>
                  <EcoScoreBadge score={h.ecoScore} />
                </div>
                <h3 className="font-bold text-[#143D2B]">{h.name}</h3>
                <p className="text-xs text-[#143D2B]/70 mt-1">
                  {h.items?.length || 0} products · {h.packaging?.name}
                </p>
                <p className="text-lg font-bold text-[#143D2B] mt-2">
                  {formatINR(h.perHamperPrice)} <span className="text-xs font-normal">/ hamper</span>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#143D2B]/10 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/builder?hamperId=${h._id}`)}
                  className="flex-1 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold"
                >
                  Open in Builder
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteHamper(h._id)}
                  className="p-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50"
                  aria-label="Delete hamper"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
