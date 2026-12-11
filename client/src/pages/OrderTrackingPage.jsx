import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  MapPin,
  RotateCcw,
  XCircle,
  Clock,
} from 'lucide-react';
import api from '../api/axios';
import { useHamperDraft } from '../context/HamperDraftContext';
import { useToast } from '../context/ToastContext';
import { formatDateIN, formatINR } from '../utils/formatters';

const TIMELINE_STEPS = ['Pending', 'Confirmed', 'In Production', 'Shipped', 'Delivered'];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { loadHamper } = useHamperDraft();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order._id}/cancel`);
      setOrder(data.order);
      toast.info('Order cancelled and product stock restored.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReorder = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order._id}/reorder`);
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
      toast.success('Loaded order items into Hamper Builder!');
      navigate('/builder');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-[#143D2B]">Order Not Found</h2>
        <Link
          to="/dashboard"
          className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);
  const canCancel = ['Pending', 'Confirmed'].includes(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B]/75 hover:text-[#143D2B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleReorder}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#143D2B] text-xs font-bold text-[#143D2B] hover:bg-[#EFE9DA]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reorder
          </button>
          {canCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 text-xs font-bold text-red-700 hover:bg-red-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-[#143D2B]/15 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#143D2B]/10 pb-4">
          <div>
            <p className="text-xs uppercase font-bold text-[#997120]">
              Bulk Order · Quote {order.quotationNumber}
            </p>
            <h1 className="text-2xl font-bold text-[#143D2B] mt-0.5">{order.orderNumber}</h1>
            <p className="text-xs text-[#143D2B]/70 mt-1">
              {order.companyName} · {order.quantity} × {order.hamperName} · Target Delivery:{' '}
              <span className="font-semibold text-[#143D2B]">
                {formatDateIN(order.deliveryDate)}
              </span>
            </p>
          </div>
          <div className="sm:text-right">
            <span
              className={`inline-block px-3.5 py-1 rounded-full text-xs font-bold ${
                order.status === 'Cancelled'
                  ? 'bg-red-100 text-red-800'
                  : order.status === 'Delivered'
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-[#143D2B] text-[#E8D5A3]'
              }`}
            >
              {order.status}
            </span>
            <p className="text-xl font-bold text-[#143D2B] mt-2">
              {formatINR(order.pricingBreakdown?.grandTotal)}
            </p>
          </div>
        </div>

        {/* Offline payment banner */}
        <div className="rounded-xl bg-[#EFE9DA] border border-[#C89B3C]/40 px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-[#143D2B]">
          <Banknote className="w-4 h-4 text-[#997120]" />
          {order.paymentNote || 'Payment: to be arranged offline'}
        </div>

        {/* Visual Timeline */}
        {order.status === 'Cancelled' ? (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 font-semibold">
            This order was cancelled and inventory has been restored.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div
                  key={step}
                  className={`rounded-xl border p-3 text-center ${
                    reached
                      ? 'bg-[#143D2B] text-[#FAF8F3] border-[#143D2B]'
                      : 'bg-[#FAF8F3] text-[#143D2B]/50 border-[#143D2B]/15'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 mx-auto mb-1 ${
                      reached ? 'text-[#C89B3C]' : 'text-[#143D2B]/25'
                    }`}
                  />
                  <p className="text-xs font-bold">{step}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Addresses + Status History */}
        <div className="grid md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#143D2B]/70 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#C89B3C]" />
              Delivery Dispatch Split ({order.deliveryAddresses?.length || 0})
            </h2>
            {(order.deliveryAddresses || []).map((addr, i) => (
              <div
                key={i}
                className="rounded-xl bg-[#FAF8F3] border border-[#143D2B]/10 p-3.5 text-xs space-y-1"
              >
                <div className="flex justify-between font-bold text-[#143D2B]">
                  <span>{addr.label}</span>
                  <span>{addr.quantity} hampers</span>
                </div>
                <p className="text-[#143D2B]/80">
                  {addr.recipientName} ({addr.phone})
                </p>
                <p className="text-[#143D2B]/65">
                  {addr.addressLine1}
                  {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}, {addr.city}, {addr.state} -{' '}
                  {addr.pincode}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#143D2B]/70 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#C89B3C]" />
              Status History Log
            </h2>
            <div className="space-y-2">
              {[...(order.statusHistory || [])].reverse().map((ev, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#FAF8F3] border border-[#143D2B]/10 p-3 text-xs"
                >
                  <div className="flex justify-between font-bold text-[#143D2B]">
                    <span>{ev.status}</span>
                    <span className="font-normal text-[#143D2B]/60">
                      {new Date(ev.updatedAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {ev.note && <p className="text-[#143D2B]/75 mt-1">{ev.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
