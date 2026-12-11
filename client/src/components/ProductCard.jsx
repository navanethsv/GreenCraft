import { Link } from 'react-router-dom';
import { Palette, PackageCheck } from 'lucide-react';
import EcoScoreBadge from './EcoScoreBadge';
import { formatINR } from '../utils/formatters';

export default function ProductCard({ product, onAddToBuilder }) {
  const outOfStock = product.stock <= 0;

  return (
    <div className="bg-white rounded-2xl border border-[#143D2B]/10 shadow-sm hover:shadow-md transition flex flex-col overflow-hidden">
      <Link to={`/products/${product._id}`} className="block bg-[#FAF8F3] p-4">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-44 object-contain mx-auto"
          loading="lazy"
        />
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-[#EFE9DA] text-[#143D2B]">
            {product.category}
          </span>
          <EcoScoreBadge score={product.ecoScore} />
        </div>

        <Link
          to={`/products/${product._id}`}
          className="font-bold text-[#143D2B] hover:text-[#1F573E] line-clamp-2 text-base leading-snug"
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-xs text-[#143D2B]/70 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-3 pt-3 border-t border-[#143D2B]/10 flex items-baseline justify-between">
          <div>
            <span className="text-lg font-bold text-[#143D2B]">{formatINR(product.price)}</span>
            <span className="text-[11px] text-[#143D2B]/60 ml-1">+ {product.gstRate}% GST</span>
          </div>
          <span className="text-xs text-[#143D2B]/70">MOQ {product.minOrderQty}</span>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#143D2B]/65">
          <span className="inline-flex items-center gap-1">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-700" />
            {outOfStock ? 'Out of stock' : `${product.stock.toLocaleString('en-IN')} in stock`}
          </span>
          {product.isCustomizable && (
            <span className="inline-flex items-center gap-1 text-[#997120] font-medium">
              <Palette className="w-3.5 h-3.5" />
              Logo ready
            </span>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <Link
            to={`/products/${product._id}`}
            className="flex-1 text-center py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold text-[#143D2B] hover:bg-[#EFE9DA]"
          >
            View Details
          </Link>
          {onAddToBuilder && (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToBuilder(product)}
              className="flex-1 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold hover:bg-[#1F573E] disabled:opacity-50"
            >
              Add to Hamper
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
