import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Clock, PackageCheck, Palette, Plus } from 'lucide-react';
import api from '../api/axios';
import { EcoBreakdownCard } from '../components/EcoScoreBadge';
import { formatINR } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [ecoDetails, setEcoDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${id}`);
        if (active) {
          setProduct(data.product);
          setEcoDetails(data.ecoDetails);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-[#143D2B]">Product Unavailable</h2>
        <p className="text-sm text-[#143D2B]/70 mt-2">{error || 'Product not found'}</p>
        <Link
          to="/products"
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#143D2B]/75 hover:text-[#143D2B] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Catalogue
      </Link>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-8 flex items-center justify-center">
          <img src={product.image} alt={product.name} className="w-72 h-72 object-contain" />
        </div>

        <div className="space-y-6">
          <div>
            <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#EFE9DA] text-[#143D2B] mb-2">
              {product.category}
            </span>
            <h1 className="text-3xl font-bold text-[#143D2B]">{product.name}</h1>
            <p className="mt-3 text-sm text-[#143D2B]/75 leading-relaxed">{product.description}</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase font-semibold text-[#143D2B]/60">Unit Price</p>
              <p className="text-3xl font-bold text-[#143D2B]">
                {formatINR(product.price)}{' '}
                <span className="text-sm font-medium text-[#143D2B]/60">
                  + {product.gstRate}% GST
                </span>
              </p>
            </div>
            <div className="text-right space-y-1 text-xs text-[#143D2B]/75">
              <p className="inline-flex items-center gap-1.5 justify-end">
                <PackageCheck className="w-4 h-4 text-emerald-700" />
                {product.stock.toLocaleString('en-IN')} units in stock
              </p>
              <p>Minimum Order Qty: {product.minOrderQty} units</p>
              {product.isCustomizable && (
                <p className="inline-flex items-center gap-1 text-[#997120] font-semibold">
                  <Palette className="w-3.5 h-3.5" />
                  Logo engraving / print eligible
                </p>
              )}
            </div>
          </div>

          {product.occasions?.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs font-semibold text-[#143D2B]/60 mr-1">Ideal for:</span>
              {product.occasions.map((occ) => (
                <span
                  key={occ}
                  className="text-xs px-2.5 py-1 rounded-full bg-white border border-[#143D2B]/15 text-[#143D2B]"
                >
                  {occ}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => {
              toast.success(`Added ${product.name} to Hamper Builder`);
              navigate(`/builder?addProduct=${product._id}`);
            }}
            className="w-full py-3 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E] disabled:opacity-50 inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#C89B3C]" />
            Add to Custom Hamper Builder
          </button>

          {product.supplier && (
            <div className="rounded-2xl bg-white border border-[#143D2B]/10 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#143D2B]">
                <Building2 className="w-4 h-4 text-[#C89B3C]" />
                Supplier: {product.supplier.name}
              </div>
              <p className="text-xs text-[#143D2B]/70">
                {product.supplier.city}, {product.supplier.state} ·{' '}
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Avg. Lead Time: {product.supplier.leadTimeDays} days
                </span>
              </p>
              {product.supplier.sustainabilityFocus && (
                <p className="text-xs text-[#143D2B]/65">
                  Focus: {product.supplier.sustainabilityFocus}
                </p>
              )}
            </div>
          )}

          {ecoDetails && <EcoBreakdownCard breakdown={ecoDetails.breakdown} score={ecoDetails.score} />}
        </div>
      </div>
    </div>
  );
}
