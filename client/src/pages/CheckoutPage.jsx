import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Truck, Banknote, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { formatDateIN, formatINR } from '../utils/formatters';

function getMinDeliveryDateStr() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 7);
  return dt.toISOString().split('T')[0];
}

export default function CheckoutPage() {
  const { quotationId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const minDate = useMemo(() => getMinDeliveryDateStr(), []);
  const [deliveryDate, setDeliveryDate] = useState(minDate);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get(`/quotations/${quotationId}`)
      .then(({ data }) => {
        if (!active) return;
        const q = data.quotation;
        setQuotation(q);
        setAddresses([
          {
            label: 'Head Office',
            recipientName: q.contactPerson || '',
            phone: q.phone || '',
            addressLine1: '',
            addressLine2: '',
            city: '',
            state: '',
            pincode: '',
            quantity: q.quantity,
          },
        ]);
      })
      .catch((err) => {
        if (active) toast.error(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quotationId, toast]);

  const allocatedQty = useMemo(
    () => addresses.reduce((sum, a) => sum + (Number(a.quantity) || 0), 0),
    [addresses]
  );

  const updateAddress = (idx, field, value) => {
    setAddresses((prev) =>
      prev.map((addr, i) => (i === idx ? { ...addr, [field]: value } : addr))
    );
  };

  const addAddress = () => {
    const remaining = Math.max(1, (quotation?.quantity || 1) - allocatedQty);
    setAddresses((prev) => [
      ...prev,
      {
        label: `Branch Office ${prev.length + 1}`,
        recipientName: quotation?.contactPerson || '',
        phone: quotation?.phone || '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        pincode: '',
        quantity: remaining,
      },
    ]);
  };

  const removeAddress = (idx) => {
    setAddresses((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quotation) return;
    if (allocatedQty !== quotation.quantity) {
      toast.error(
        `Allocated address quantities (${allocatedQty}) must equal ${quotation.quantity} hampers.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        quotationId: quotation._id,
        deliveryDate,
        deliveryAddresses: addresses.map((a) => ({ ...a, quantity: Number(a.quantity) })),
        specialInstructions,
      });
      toast.success(`Order ${data.order.orderNumber} placed successfully!`);
      navigate(`/orders/${data.order._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse" />
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#143D2B]">Quotation Unavailable</h1>
        <Link
          to="/dashboard"
          className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const qtyMatches = allocatedQty === quotation.quantity;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to={`/quotations/${quotation._id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B]/75 hover:text-[#143D2B] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Quotation {quotation.quotationNumber}
      </Link>

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#143D2B]">Bulk Order Checkout</h1>
        <p className="text-sm text-[#143D2B]/70 mt-1">
          Schedule delivery at least 7 days ahead and split quantities across one or more office
          addresses.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          {/* Delivery Date */}
          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#143D2B] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#C89B3C]" />
              Delivery Schedule
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Target Delivery Date (min 7 days ahead) *
                </label>
                <input
                  type="date"
                  required
                  min={minDate}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Special Dispatch Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g., Gate pass required, deliver before 5 PM"
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Delivery Addresses */}
          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#143D2B]">Delivery Addresses</h2>
                <p className="text-xs text-[#143D2B]/70">
                  Allocated:{' '}
                  <span
                    className={`font-bold ${qtyMatches ? 'text-emerald-700' : 'text-red-700'}`}
                  >
                    {allocatedQty} / {quotation.quantity} hampers
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={addAddress}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold text-[#143D2B] hover:bg-[#EFE9DA]"
              >
                <Plus className="w-4 h-4" />
                Add Delivery Location
              </button>
            </div>

            {addresses.map((addr, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#FAF8F3] border border-[#143D2B]/15 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-[#997120]">
                    Location #{idx + 1}
                  </span>
                  {addresses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAddress(idx)}
                      className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Location Label *</label>
                    <input
                      required
                      value={addr.label}
                      onChange={(e) => updateAddress(idx, 'label', e.target.value)}
                      placeholder="Bengaluru HQ"
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Recipient Name *</label>
                    <input
                      required
                      value={addr.recipientName}
                      onChange={(e) => updateAddress(idx, 'recipientName', e.target.value)}
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Recipient Phone *</label>
                    <input
                      required
                      value={addr.phone}
                      onChange={(e) => updateAddress(idx, 'phone', e.target.value)}
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Address Line 1 *</label>
                    <input
                      required
                      value={addr.addressLine1}
                      onChange={(e) => updateAddress(idx, 'addressLine1', e.target.value)}
                      placeholder="Building, Street, Tech Park"
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Hamper Qty *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={addr.quantity}
                      onChange={(e) => updateAddress(idx, 'quantity', e.target.value)}
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">City *</label>
                    <input
                      required
                      value={addr.city}
                      onChange={(e) => updateAddress(idx, 'city', e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">State *</label>
                    <input
                      required
                      value={addr.state}
                      onChange={(e) => updateAddress(idx, 'state', e.target.value)}
                      placeholder="Karnataka"
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Pincode *</label>
                    <input
                      required
                      value={addr.pincode}
                      onChange={(e) => updateAddress(idx, 'pincode', e.target.value)}
                      placeholder="560001"
                      className="w-full rounded-xl border border-[#143D2B]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting || !qtyMatches}
            className="w-full py-3.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E] disabled:opacity-50 inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-[#C89B3C]" />
            {submitting ? 'Confirming Bulk Order...' : 'Confirm & Place Bulk Order'}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#143D2B]/10 p-6 space-y-4 lg:sticky lg:top-20">
          <h2 className="text-lg font-bold text-[#143D2B]">Order Summary</h2>
          <div className="text-xs space-y-2 border-b border-[#143D2B]/10 pb-4">
            <div className="flex justify-between">
              <span className="text-[#143D2B]/70">Quotation</span>
              <span className="font-bold">{quotation.quotationNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#143D2B]/70">Company</span>
              <span className="font-semibold">{quotation.companyName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#143D2B]/70">Hamper</span>
              <span className="font-semibold">{quotation.hamperName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#143D2B]/70">Total Quantity</span>
              <span className="font-bold">{quotation.quantity} hampers</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#143D2B]/70">Valid Until</span>
              <span>{formatDateIN(quotation.validUntil)}</span>
            </div>
          </div>

          <div className="flex justify-between items-baseline">
            <span className="text-sm font-bold text-[#143D2B]">Grand Total</span>
            <span className="text-2xl font-bold text-[#143D2B]">
              {formatINR(quotation.pricingBreakdown.grandTotal)}
            </span>
          </div>

          <div className="rounded-xl bg-[#EFE9DA] border border-[#C89B3C]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#143D2B]">
            <Banknote className="w-4 h-4 text-[#997120] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Payment: to be arranged offline</p>
              <p className="text-[#143D2B]/75 mt-0.5">
                No online card charge is taken. Our corporate desk shares invoice & NEFT/PO details
                upon confirmation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
