import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Bookmark,
  FileText,
  Upload,
  Info,
  X,
  Gift,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useHamperDraft } from '../context/HamperDraftContext';
import EcoScoreBadge, { EcoBreakdownCard } from '../components/EcoScoreBadge';
import { calculateHamperEcoScore } from '../utils/ecoScore';
import { formatINR, resolveAssetUrl } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Drinkware',
  'Tech & Desk',
  'Eco Stationery',
  'Gourmet & Wellness',
  'Bags & Apparel',
  'Festive & Decor',
];

export default function HamperBuilderPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { draft, loadHamper, addItem, updateItemQty, removeItem, updateField, clearDraft } =
    useHamperDraft();

  const [products, setProducts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [packagingOptions, setPackagingOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [minEco, setMinEco] = useState(0);

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ecoModalOpen, setEcoModalOpen] = useState(false);

  // Load initial catalogue, templates, packaging config, and URL query triggers
  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const [prodRes, tplRes, cfgRes] = await Promise.all([
          api.get('/products', { params: { inStockOnly: 'true', limit: 100 } }),
          api.get('/hampers/templates'),
          api.get('/hampers/config'),
        ]);
        if (!active) return;
        const allProds = prodRes.data.products || [];
        setProducts(allProds);
        setTemplates(tplRes.data.templates || []);
        setPackagingOptions(cfgRes.data.packagingOptions || []);

        const addProductId = searchParams.get('addProduct');
        const hamperId = searchParams.get('hamperId');

        if (hamperId) {
          const { data } = await api.get(`/hampers/${hamperId}`);
          if (active && data.hamper) {
            loadHamper(data.hamper, { preserveId: !data.hamper.isTemplate });
          }
          setSearchParams({}, { replace: true });
        } else if (addProductId) {
          const found = allProds.find((p) => p._id === addProductId);
          if (found) addItem(found, 1);
          setSearchParams({}, { replace: true });
        }
      } catch (err) {
        if (active) toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []); // run once on mount

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (minEco > 0 && p.ecoScore < minEco) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.name} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, category, minEco, search]);

  const selectedPackaging = useMemo(
    () =>
      packagingOptions.find((opt) => opt.id === draft.packagingOptionId) ||
      packagingOptions[0] || {
        id: 'kraft-eco-box',
        name: 'Signature Deep-Green Kraft Gift Box',
        pricePerHamper: 75,
        accentColor: '#143D2B',
      },
    [packagingOptions, draft.packagingOptionId]
  );

  const productsSubtotalPerHamper = useMemo(
    () => draft.items.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
    [draft.items]
  );

  const perHamperPrice = productsSubtotalPerHamper + (selectedPackaging.pricePerHamper || 0);
  const hamperEco = useMemo(() => calculateHamperEcoScore(draft.items), [draft.items]);

  const handleApplyTemplate = (tpl) => {
    loadHamper(tpl, { preserveId: false });
    toast.success(`Loaded template: ${tpl.name}`);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      toast.error('Only PNG and JPG images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo image must be 2 MB or smaller.');
      return;
    }
    if (!isAuthenticated) {
      toast.error('Please sign in to upload your company logo.');
      navigate('/login', { state: { from: '/builder' } });
      return;
    }

    const formData = new FormData();
    formData.append('logo', file);
    setUploadingLogo(true);
    try {
      const { data } = await api.post('/hampers/upload-logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateField('logoUrl', data.logoUrl);
      toast.success('Company logo uploaded onto box preview!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const saveHamperToAccount = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save hampers to your account.');
      navigate('/login', { state: { from: '/builder' } });
      return null;
    }
    if (draft.items.length === 0) {
      toast.error('Add at least one item to your hamper first.');
      return null;
    }

    setSaving(true);
    try {
      const payload = {
        name: draft.name || 'Custom Corporate Hamper',
        description: draft.description || '',
        occasion: draft.occasion || 'Corporate Gifting',
        packagingOptionId: selectedPackaging.id,
        greetingCardMessage: draft.greetingCardMessage || '',
        logoUrl: draft.logoUrl || '',
        source: draft.source || 'manual',
        items: draft.items.map((i) => ({
          product: i.product._id,
          quantity: i.quantity,
        })),
      };

      const res = draft._id
        ? await api.put(`/hampers/${draft._id}`, payload)
        : await api.post('/hampers', payload);

      loadHamper(res.data.hamper, { preserveId: true });
      toast.success('Hamper saved to your account!');
      return res.data.hamper;
    } catch (err) {
      toast.error(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleProceedToQuotation = async () => {
    if (draft.items.length === 0) {
      toast.error('Add at least one item before generating a quotation.');
      return;
    }
    if (!isAuthenticated) {
      toast.info('Please sign in to generate a corporate quotation.');
      navigate('/login', { state: { from: '/quotations/new' } });
      return;
    }
    navigate('/quotations/new');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-[#143D2B]">Custom Hamper Builder</h1>
          <p className="text-sm text-[#143D2B]/70 mt-1">
            Start from a curated template or mix & match products with live Eco Score and box preview.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/ai-assistant"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C89B3C] bg-[#C89B3C]/10 text-xs font-semibold text-[#143D2B] hover:bg-[#C89B3C]/20"
          >
            <Sparkles className="w-4 h-4 text-[#C89B3C]" />
            Ask AI Assistant
          </Link>
          <button
            type="button"
            onClick={() => {
              clearDraft();
              toast.info('Cleared hamper draft');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#143D2B]/20 text-xs font-semibold text-[#143D2B] hover:bg-[#EFE9DA]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Templates Bar */}
      <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#143D2B]/70">
            Quick-Start B2B Templates
          </h2>
          <span className="text-xs text-[#143D2B]/55">Click any template to load & customize</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {templates.map((tpl) => (
            <button
              key={tpl._id}
              type="button"
              onClick={() => handleApplyTemplate(tpl)}
              className="text-left rounded-xl border border-[#143D2B]/15 p-3 hover:border-[#143D2B] hover:bg-[#FAF8F3] transition"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-[10px] font-bold uppercase text-[#997120]">
                  {tpl.occasion}
                </span>
                <EcoScoreBadge score={tpl.ecoScore} />
              </div>
              <p className="font-bold text-sm text-[#143D2B] line-clamp-1">{tpl.name}</p>
              <p className="text-xs text-[#143D2B]/65 mt-0.5">
                {tpl.items?.length || 0} items · {formatINR(tpl.perHamperPrice)}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Picker */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-[#143D2B]/10 p-4 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-[#143D2B]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products to add..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#143D2B]/20 text-sm"
                />
              </div>
              <select
                value={minEco}
                onChange={(e) => setMinEco(Number(e.target.value))}
                className="rounded-xl border border-[#143D2B]/20 px-3 py-2 text-sm bg-white"
              >
                <option value={0}>Any Eco Score</option>
                <option value={60}>Eco Score 60+</option>
                <option value={75}>Eco Score 75+</option>
                <option value={85}>Eco Score 85+</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    category === cat
                      ? 'bg-[#143D2B] text-[#FAF8F3]'
                      : 'bg-[#FAF8F3] text-[#143D2B] hover:bg-[#EFE9DA]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredProducts.map((p) => {
                const inHamper = draft.items.find((i) => i.product._id === p._id);
                return (
                  <div
                    key={p._id}
                    className={`bg-white rounded-2xl border p-3.5 flex gap-3 items-center transition ${
                      inHamper ? 'border-[#143D2B] ring-1 ring-[#143D2B]' : 'border-[#143D2B]/10'
                    }`}
                  >
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-16 h-16 object-contain rounded-xl bg-[#FAF8F3] p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-semibold uppercase text-[#143D2B]/60">
                          {p.category}
                        </span>
                        <EcoScoreBadge score={p.ecoScore} />
                      </div>
                      <p className="font-bold text-sm text-[#143D2B] truncate mt-0.5">{p.name}</p>
                      <p className="text-xs text-[#143D2B]/70 mt-0.5">
                        <span className="font-bold text-[#143D2B]">{formatINR(p.price)}</span> · Stock{' '}
                        {p.stock.toLocaleString('en-IN')}
                      </p>

                      <div className="mt-2">
                        {inHamper ? (
                          <div className="inline-flex items-center gap-2 bg-[#FAF8F3] rounded-lg border border-[#143D2B]/20 px-2 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateItemQty(p._id, inHamper.quantity - 1)}
                              className="p-0.5 hover:text-red-700"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold px-1">{inHamper.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(p._id, inHamper.quantity + 1)}
                              className="p-0.5 hover:text-emerald-700"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addItem(p, 1)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#143D2B] text-[#FAF8F3] text-xs font-semibold hover:bg-[#1F573E]"
                          >
                            <Plus className="w-3 h-3" />
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Visual Box Preview + Packaging + Eco Score + Save/Quote */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          {/* Box Preview Card */}
          <div className="bg-white rounded-2xl border border-[#143D2B]/15 shadow-sm overflow-hidden">
            <div
              className="p-5 text-[#FAF8F3] relative"
              style={{ backgroundColor: selectedPackaging.accentColor || '#143D2B' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#E8D5A3] font-semibold">
                    Live Box Preview · {selectedPackaging.name}
                  </p>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    className="mt-1 bg-white/10 border border-white/20 rounded-lg px-2.5 py-1 text-base font-bold text-white w-full focus:outline-none focus:bg-white/20"
                    placeholder="Hamper Name"
                  />
                </div>
                {draft.logoUrl ? (
                  <div className="bg-white rounded-xl p-1.5 shadow shrink-0 flex flex-col items-center">
                    <img
                      src={resolveAssetUrl(draft.logoUrl)}
                      alt="Company Logo"
                      className="h-12 w-12 object-contain"
                    />
                    <span className="text-[9px] font-bold text-[#143D2B] uppercase mt-0.5">
                      Your Logo
                    </span>
                  </div>
                ) : (
                  <div className="h-14 w-14 rounded-xl border border-dashed border-white/40 flex flex-col items-center justify-center text-[9px] text-white/75 text-center p-1 shrink-0">
                    <Gift className="w-4 h-4 mb-0.5 text-[#E8D5A3]" />
                    Logo Slot
                  </div>
                )}
              </div>

              {/* Items inside the visual box */}
              <div className="mt-4 bg-[#FAF8F3]/95 text-[#143D2B] rounded-xl p-3">
                {draft.items.length === 0 ? (
                  <p className="text-xs text-center text-[#143D2B]/60 py-4">
                    Your box is empty — add items from the left or choose a template above.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {draft.items.map((entry) => (
                      <div
                        key={entry.product._id}
                        className="flex items-center gap-1.5 bg-white border border-[#143D2B]/10 rounded-lg px-2 py-1 text-xs"
                      >
                        <img
                          src={entry.product.image}
                          alt={entry.product.name}
                          className="w-6 h-6 object-contain"
                        />
                        <span className="font-semibold">
                          {entry.quantity}× {entry.product.name.slice(0, 18)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {draft.greetingCardMessage && (
                  <div className="mt-2.5 pt-2 border-t border-[#143D2B]/10 text-xs italic text-[#143D2B]/80">
                    Greeting Card: “{draft.greetingCardMessage}”
                  </div>
                )}
              </div>
            </div>

            {/* Live Price + Eco Score Bar */}
            <div className="p-4 bg-[#FAF8F3] border-b border-[#143D2B]/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase font-semibold text-[#143D2B]/60">
                  Per-Hamper Cost (Products + Box, pre-GST)
                </p>
                <p className="text-2xl font-bold text-[#143D2B]">{formatINR(perHamperPrice)}</p>
              </div>
              <div className="text-right">
                <EcoScoreBadge score={hamperEco.score} size="lg" />
                <button
                  type="button"
                  onClick={() => setEcoModalOpen(true)}
                  className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#143D2B] hover:underline ml-auto"
                >
                  <Info className="w-3 h-3" />
                  How it was calculated
                </button>
              </div>
            </div>

            {/* Selected Items List */}
            <div className="p-4 space-y-2.5 max-h-60 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase text-[#143D2B]/70">
                  Selected Items ({draft.items.length})
                </h3>
                <span className="text-xs font-semibold text-[#143D2B]">
                  Items Subtotal: {formatINR(productsSubtotalPerHamper)}
                </span>
              </div>
              {draft.items.map((entry) => (
                <div
                  key={entry.product._id}
                  className="flex items-center justify-between gap-2 text-xs bg-[#FAF8F3] rounded-xl px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#143D2B] truncate">{entry.product.name}</p>
                    <p className="text-[#143D2B]/60">
                      {formatINR(entry.product.price)} × {entry.quantity} ={' '}
                      <span className="font-bold text-[#143D2B]">
                        {formatINR(entry.product.price * entry.quantity)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateItemQty(entry.product._id, entry.quantity - 1)}
                      className="p-1 rounded bg-white border border-[#143D2B]/15"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-bold">{entry.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(entry.product._id, entry.quantity + 1)}
                      className="p-1 rounded bg-white border border-[#143D2B]/15"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(entry.product._id)}
                      className="p-1 text-red-700 hover:bg-red-50 rounded"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Packaging, Logo & Card Controls */}
            <div className="p-4 border-t border-[#143D2B]/10 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#143D2B]/70 mb-1.5">
                  Packaging Box Choice
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {packagingOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 cursor-pointer text-xs ${
                        selectedPackaging.id === opt.id
                          ? 'border-[#143D2B] bg-[#FAF8F3]'
                          : 'border-[#143D2B]/15'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="packaging"
                          checked={selectedPackaging.id === opt.id}
                          onChange={() => updateField('packagingOptionId', opt.id)}
                          className="accent-[#143D2B]"
                        />
                        <div>
                          <p className="font-semibold text-[#143D2B]">{opt.name}</p>
                          <p className="text-[11px] text-[#143D2B]/60">{opt.description}</p>
                        </div>
                      </div>
                      <span className="font-bold shrink-0">{formatINR(opt.pricePerHamper)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#143D2B]/70 mb-1">
                  Greeting Card Message
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={draft.greetingCardMessage}
                  onChange={(e) => updateField('greetingCardMessage', e.target.value)}
                  placeholder="Optional custom note printed inside each hamper..."
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#143D2B]/70 mb-1">
                  Company Logo (PNG/JPG, max 2 MB)
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#143D2B]/30 px-3 py-2 text-xs font-semibold text-[#143D2B] hover:bg-[#FAF8F3] cursor-pointer">
                    <Upload className="w-4 h-4 text-[#C89B3C]" />
                    {uploadingLogo
                      ? 'Uploading...'
                      : draft.logoUrl
                      ? 'Replace Company Logo'
                      : 'Upload PNG/JPG Logo'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      className="hidden"
                    />
                  </label>
                  {draft.logoUrl && (
                    <button
                      type="button"
                      onClick={() => updateField('logoUrl', '')}
                      className="px-3 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving || draft.items.length === 0}
                  onClick={saveHamperToAccount}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#143D2B] text-[#143D2B] text-xs font-bold hover:bg-[#EFE9DA] disabled:opacity-50"
                >
                  <Bookmark className="w-4 h-4" />
                  {saving ? 'Saving...' : draft._id ? 'Update Saved' : 'Save Hamper'}
                </button>
                <button
                  type="button"
                  disabled={draft.items.length === 0}
                  onClick={handleProceedToQuotation}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-bold hover:bg-[#1F573E] disabled:opacity-50"
                >
                  <FileText className="w-4 h-4 text-[#C89B3C]" />
                  Get Quotation
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Eco Score Explanation Modal */}
      {ecoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#143D2B]">Hamper Eco Score Calculation</h2>
                <p className="text-xs text-[#143D2B]/65">
                  Hamper Eco Score ({hamperEco.score}/100) is the average across your{' '}
                  {hamperEco.totalUnits} item unit(s). Certifications are sample data.
                </p>
              </div>
              <button type="button" onClick={() => setEcoModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {hamperEco.itemScores.length === 0 ? (
              <p className="text-sm text-[#143D2B]/70">Add items to see the eco breakdown.</p>
            ) : (
              <div className="space-y-4">
                {hamperEco.itemScores.map((item) => (
                  <div key={item.productId} className="space-y-2">
                    <p className="text-xs font-bold text-[#143D2B]">
                      {item.quantity}× {item.name}
                    </p>
                    <EcoBreakdownCard breakdown={item.breakdown} score={item.ecoScore} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
