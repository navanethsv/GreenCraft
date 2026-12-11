import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, RefreshCw, PackageOpen } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'All',
  'Drinkware',
  'Tech & Desk',
  'Eco Stationery',
  'Gourmet & Wellness',
  'Bags & Apparel',
  'Festive & Decor',
];

export default function ProductCataloguePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [occasion, setOccasion] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minEcoScore, setMinEcoScore] = useState(0);
  const [customizableOnly, setCustomizableOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [sort, setSort] = useState('eco_desc');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        sort,
        inStockOnly: String(inStockOnly),
        limit: 100,
      };
      if (search.trim()) params.search = search.trim();
      if (category !== 'All') params.category = category;
      if (occasion) params.occasion = occasion;
      if (maxPrice) params.maxPrice = maxPrice;
      if (minEcoScore > 0) params.minEcoScore = minEcoScore;
      if (customizableOnly) params.customizable = 'true';

      const { data } = await api.get('/products', { params });
      setProducts(data.products || []);
      if (data.facets?.occasions) {
        setOccasions(data.facets.occasions);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, occasion, maxPrice, minEcoScore, customizableOnly, inStockOnly, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const handleAddToBuilder = (product) => {
    toast.success(`Opening Hamper Builder with ${product.name}`);
    navigate(`/builder?addProduct=${product._id}`);
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setOccasion('');
    setMaxPrice('');
    setMinEcoScore(0);
    setCustomizableOnly(false);
    setInStockOnly(true);
    setSort('eco_desc');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#143D2B]">Corporate Gift Catalogue</h1>
          <p className="mt-1 text-sm text-[#143D2B]/70">
            Browse verified B2B gifts with transparent GST rates, MOQs, and deterministic Eco Scores.
          </p>
        </div>
        <div className="text-sm font-medium text-[#143D2B]/70">
          Showing <span className="font-bold text-[#143D2B]">{products.length}</span> products
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              category === cat
                ? 'bg-[#143D2B] text-[#FAF8F3]'
                : 'bg-white border border-[#143D2B]/15 text-[#143D2B] hover:bg-[#EFE9DA]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-[#143D2B]/70 mb-1">Search</label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#143D2B]/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bottles, diyas, seed paper..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#143D2B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143D2B]/70 mb-1">Occasion</label>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#143D2B]/20 text-sm bg-white"
          >
            <option value="">All Occasions</option>
            {occasions.map((occ) => (
              <option key={occ} value={occ}>
                {occ}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143D2B]/70 mb-1">Max Price (₹)</label>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="e.g. 500"
            className="w-full px-3 py-2 rounded-xl border border-[#143D2B]/20 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143D2B]/70 mb-1">
            Min Eco Score: {minEcoScore}
          </label>
          <input
            type="range"
            min="0"
            max="90"
            step="10"
            value={minEcoScore}
            onChange={(e) => setMinEcoScore(Number(e.target.value))}
            className="w-full accent-[#143D2B]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#143D2B]/70 mb-1">Sort By</label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#143D2B]/20 text-sm bg-white"
          >
            <option value="eco_desc">Highest Eco Score</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Added</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#143D2B]/10">
          <div className="flex flex-wrap gap-4 text-xs font-medium text-[#143D2B]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#143D2B]"
              />
              In-stock only
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={customizableOnly}
                onChange={(e) => setCustomizableOnly(e.target.checked)}
                className="accent-[#143D2B]"
              />
              Logo customizable only
            </label>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D2B]/75 hover:text-[#143D2B]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Reset filters
          </button>
        </div>
      </div>

      {/* States */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse p-4 space-y-3"
            >
              <div className="h-40 rounded-xl bg-[#EFE9DA]" />
              <div className="h-4 w-2/3 bg-[#EFE9DA] rounded" />
              <div className="h-3 w-full bg-[#EFE9DA] rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-8 text-center">
          <p className="text-red-800 font-semibold">{error}</p>
          <button
            type="button"
            onClick={fetchProducts}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#143D2B] text-white text-sm font-semibold"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#143D2B]/10 p-12 text-center">
          <PackageOpen className="w-10 h-10 text-[#C89B3C] mx-auto mb-3" />
          <h3 className="font-bold text-lg text-[#143D2B]">No matching products found</h3>
          <p className="text-sm text-[#143D2B]/65 mt-1">
            Try clearing some filters or adjusting your maximum price or eco score slider.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-5 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-sm font-semibold"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} onAddToBuilder={handleAddToBuilder} />
          ))}
        </div>
      )}
    </div>
  );
}
