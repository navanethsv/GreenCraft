import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Info,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sliders,
  MessageSquareText,
} from 'lucide-react';
import api from '../api/axios';
import EcoScoreBadge from '../components/EcoScoreBadge';
import { useHamperDraft } from '../context/HamperDraftContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/formatters';

const OCCASIONS = [
  'Diwali',
  'Employee Welcome',
  'New Year',
  'Client Appreciation',
  'Conference',
];

const CATEGORIES = [
  'Drinkware',
  'Tech & Desk',
  'Eco Stationery',
  'Gourmet & Wellness',
  'Bags & Apparel',
  'Festive & Decor',
];

const SAMPLE_PROMPTS = [
  '300 Diwali hampers at ₹1,200 each',
  '150 eco-friendly employee welcome kits under ₹1,400',
  '500 conference delegate kits at ₹600 per hamper',
];

export default function AiAssistantPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { loadHamper } = useHamperDraft();

  const [mode, setMode] = useState('prompt'); // 'prompt' | 'form'
  const [prompt, setPrompt] = useState('');
  const [occasion, setOccasion] = useState('Diwali');
  const [budgetPerHamper, setBudgetPerHamper] = useState(1200);
  const [quantity, setQuantity] = useState(300);
  const [categories, setCategories] = useState([]);
  const [ecoPreference, setEcoPreference] = useState('high');
  const [mustHaveItems, setMustHaveItems] = useState([]);

  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/products', { params: { inStockOnly: 'true', limit: 100 } })
      .then(({ data }) => setCatalogProducts(data.products || []))
      .catch(() => {});
  }, []);

  const toggleCategory = (cat) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleMustHave = (id) => {
    setMustHaveItems((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runRecommend = async (overridePayload = null) => {
    setError('');
    setLoading(true);
    try {
      const payload =
        overridePayload ||
        (mode === 'prompt'
          ? { prompt }
          : {
              prompt,
              occasion,
              budgetPerHamper: Number(budgetPerHamper),
              quantity: Number(quantity),
              categories,
              ecoPreference,
              mustHaveItems,
            });

      const { data } = await api.post('/ai/recommend', payload);
      setResult(data);
      if (data.parsedCriteria) {
        if (mode === 'prompt') {
          setOccasion(data.parsedCriteria.occasion || 'Corporate Gifting');
          setBudgetPerHamper(data.parsedCriteria.budgetPerHamper || 1000);
          setQuantity(data.parsedCriteria.quantity || 100);
        }
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'prompt' && !prompt.trim()) {
      toast.error('Please enter your corporate gifting request.');
      return;
    }
    runRecommend();
  };

  const handleOpenInBuilder = (option) => {
    const qty = result?.parsedCriteria?.quantity || quantity || 100;
    loadHamper(
      {
        name: option.title,
        description: option.summary,
        occasion: result?.parsedCriteria?.occasion || occasion,
        items: option.items.map((i) => ({ product: i.product, quantity: i.quantity })),
        packaging: { optionId: option.packaging.id },
        source: result?.source === 'gemini' ? 'ai-gemini' : 'ai-rule-based',
      },
      { preserveId: false, suggestedQuantity: qty }
    );
    toast.success(`Loaded "${option.title}" into Hamper Builder`);
    navigate('/builder');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-3xl mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C89B3C]/20 text-[#143D2B] text-xs font-bold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#C89B3C]" />
          AI Corporate Gift Curator
        </span>
        <h1 className="text-3xl font-bold text-[#143D2B]">AI Gift Assistant</h1>
        <p className="mt-1.5 text-sm text-[#143D2B]/75">
          Describe your gifting campaign in plain English or fill the structured form. Every item is
          validated against real inventory and stock before pricing.
        </p>
      </div>

      {/* Budget definition callout */}
      <div className="mb-6 rounded-2xl bg-[#EFE9DA] border border-[#C89B3C]/40 px-4 py-3 flex items-start gap-2.5 text-xs text-[#143D2B]">
        <Info className="w-4 h-4 text-[#997120] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">How Budget Works:</span> Target budget per hamper covers{' '}
          <span className="font-semibold">products + packaging box per hamper, before GST and delivery</span>.
          If an AI suggestion exceeds your budget, our server budget optimizer automatically trims or
          swaps items to fit.
        </div>
      </div>

      {/* Input Panel */}
      <div className="bg-white rounded-2xl border border-[#143D2B]/10 shadow-sm p-6 mb-8">
        <div className="flex gap-2 mb-5 border-b border-[#143D2B]/10 pb-3">
          <button
            type="button"
            onClick={() => setMode('prompt')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              mode === 'prompt'
                ? 'bg-[#143D2B] text-[#FAF8F3]'
                : 'bg-[#FAF8F3] text-[#143D2B] hover:bg-[#EFE9DA]'
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            Plain English Request
          </button>
          <button
            type="button"
            onClick={() => setMode('form')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              mode === 'form'
                ? 'bg-[#143D2B] text-[#FAF8F3]'
                : 'bg-[#FAF8F3] text-[#143D2B] hover:bg-[#EFE9DA]'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Structured Requirements Form
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'prompt' ? (
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-[#143D2B]">
                Describe what you need
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., 300 Diwali hampers at ₹1,200 each with dry fruits, diyas, and eco-friendly packaging"
                className="w-full rounded-xl border border-[#143D2B]/20 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#143D2B]"
              />
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-[#143D2B]/60">Try:</span>
                {SAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setPrompt(ex)}
                    className="text-xs px-3 py-1 rounded-full bg-[#FAF8F3] border border-[#143D2B]/15 text-[#143D2B] hover:bg-[#EFE9DA]"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1">Occasion</label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 bg-white"
                >
                  {OCCASIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1">
                  Budget / Hamper (₹ pre-GST)
                </label>
                <input
                  type="number"
                  min="50"
                  required
                  value={budgetPerHamper}
                  onChange={(e) => setBudgetPerHamper(e.target.value)}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1">
                  Number of Hampers
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1">
                  Eco Preference
                </label>
                <select
                  value={ecoPreference}
                  onChange={(e) => setEcoPreference(e.target.value)}
                  className="w-full rounded-xl border border-[#143D2B]/20 px-3 py-2 bg-white"
                >
                  <option value="high">High Sustainability Priority</option>
                  <option value="balanced">Balanced Value & Eco</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1.5">
                  Preferred Categories (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        categories.includes(cat)
                          ? 'bg-[#143D2B] text-[#FAF8F3] border-[#143D2B]'
                          : 'bg-[#FAF8F3] text-[#143D2B] border-[#143D2B]/15'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-[#143D2B]/75 mb-1.5">
                  Must-Have Items (Optional — pick up to 3)
                </label>
                <div className="max-h-36 overflow-y-auto border border-[#143D2B]/15 rounded-xl p-2 grid sm:grid-cols-3 gap-1.5">
                  {catalogProducts.map((p) => {
                    const checked = mustHaveItems.includes(p._id);
                    return (
                      <label
                        key={p._id}
                        className={`flex items-center gap-2 text-xs px-2 py-1 rounded-lg cursor-pointer ${
                          checked ? 'bg-[#143D2B]/10 font-semibold' : 'hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && mustHaveItems.length >= 3}
                          onChange={() => toggleMustHave(p._id)}
                          className="accent-[#143D2B]"
                        />
                        <span className="truncate">
                          {p.name} ({formatINR(p.price)})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] font-semibold text-sm hover:bg-[#1F573E] disabled:opacity-60 shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-[#C89B3C]" />
              {loading ? 'Curating Hamper Options...' : 'Generate Hamper Options'}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-5 text-sm text-red-800 mb-6">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-white border border-[#143D2B]/10 animate-pulse p-5"
            />
          ))}
        </div>
      )}

      {!loading && result && !result.fitsBudget && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-950">Budget Too Low / Insufficient Stock</h3>
              <p className="text-sm text-amber-900 mt-1">{result.message}</p>
            </div>
          </div>
          {result.minimumBudgetNeeded && (
            <button
              type="button"
              onClick={() =>
                runRecommend({
                  ...result.parsedCriteria,
                  budgetPerHamper: result.minimumBudgetNeeded,
                })
              }
              className="shrink-0 px-4 py-2 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-bold hover:bg-[#1F573E]"
            >
              Retry at {formatINR(result.minimumBudgetNeeded)} / hamper
            </button>
          )}
        </div>
      )}

      {!loading && result && result.fitsBudget && result.options?.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  result.source === 'gemini'
                    ? 'bg-[#143D2B] text-[#FAF8F3]'
                    : 'bg-[#C89B3C]/25 text-[#143D2B]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {result.sourceLabel}
              </span>
              <span className="text-xs text-[#143D2B]/70">
                {result.parsedCriteria.quantity} × {result.parsedCriteria.occasion} hampers · Max{' '}
                {formatINR(result.parsedCriteria.budgetPerHamper)}/hamper (products + box, pre-GST)
              </span>
            </div>
            {result.fallbackReason && (
              <p className="text-xs text-[#143D2B]/60">{result.fallbackReason}</p>
            )}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {result.options.map((opt) => (
              <div
                key={opt.tier}
                className="bg-white rounded-2xl border border-[#143D2B]/15 shadow-sm flex flex-col overflow-hidden"
              >
                <div className="p-5 bg-[#FAF8F3] border-b border-[#143D2B]/10">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#143D2B] text-[#E8D5A3]">
                      {opt.tier}
                    </span>
                    <EcoScoreBadge score={opt.ecoScore} />
                  </div>
                  <h3 className="text-lg font-bold text-[#143D2B]">{opt.title}</h3>
                  <p className="text-xs text-[#143D2B]/70 mt-1">{opt.summary}</p>
                  {opt.budgetOptimized && (
                    <p className="mt-2 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-2.5 py-1">
                      {opt.optimizationNote}
                    </p>
                  )}
                </div>

                <div className="p-5 flex-1 space-y-3">
                  <div className="space-y-2">
                    {opt.items.map((entry) => (
                      <div
                        key={entry.product._id}
                        className="flex items-start gap-2.5 text-xs pb-2 border-b border-[#143D2B]/10 last:border-0"
                      >
                        <img
                          src={entry.product.image}
                          alt={entry.product.name}
                          className="w-10 h-10 object-contain rounded bg-[#FAF8F3] p-0.5 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between gap-2">
                            <p className="font-semibold text-[#143D2B]">
                              {entry.quantity}× {entry.product.name}
                            </p>
                            <span className="font-bold shrink-0">
                              {formatINR(entry.product.price * entry.quantity)}
                            </span>
                          </div>
                          <p className="text-[#143D2B]/65 mt-0.5">{entry.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#FAF8F3] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#143D2B]/70">Packaging ({opt.packaging.name})</span>
                      <span className="font-semibold">{formatINR(opt.packagingCost)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-[#143D2B] pt-1 border-t border-[#143D2B]/10">
                      <span>Per Hamper (pre-GST)</span>
                      <span>{formatINR(opt.perHamperPrice)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#143D2B]/65">
                      <span>Est. {result.parsedCriteria.quantity} hampers (pre-GST)</span>
                      <span>
                        {formatINR(opt.perHamperPrice * result.parsedCriteria.quantity)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-[#143D2B]/10">
                  <button
                    type="button"
                    onClick={() => handleOpenInBuilder(opt)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#143D2B] text-[#FAF8F3] text-xs font-bold hover:bg-[#1F573E]"
                  >
                    Open in Hamper Builder
                    <ArrowRight className="w-4 h-4 text-[#C89B3C]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
