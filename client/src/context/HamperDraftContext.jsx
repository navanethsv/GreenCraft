import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'corpgift_hamper_draft';

const DEFAULT_DRAFT = {
  _id: null,
  name: 'Custom Corporate Hamper',
  description: '',
  occasion: 'Corporate Gifting',
  items: [], // [{ product: {...}, quantity: 1 }]
  packagingOptionId: 'kraft-eco-box',
  greetingCardMessage: '',
  logoUrl: '',
  source: 'manual',
  suggestedQuantity: 100,
};

const HamperDraftContext = createContext(null);

export function HamperDraftProvider({ children }) {
  const [draft, setDraft] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_DRAFT, ...JSON.parse(saved) } : DEFAULT_DRAFT;
    } catch {
      return DEFAULT_DRAFT;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota issues
    }
  }, [draft]);

  const loadHamper = useCallback((hamperData, { preserveId = false, suggestedQuantity } = {}) => {
    const items = (hamperData.items || [])
      .filter((entry) => entry.product)
      .map((entry) => ({
        product: entry.product,
        quantity: Math.max(1, Number(entry.quantity) || 1),
      }));

    setDraft((prev) => ({
      ...DEFAULT_DRAFT,
      _id: preserveId ? hamperData._id || null : null,
      name: hamperData.name || 'Custom Corporate Hamper',
      description: hamperData.description || '',
      occasion: hamperData.occasion || 'Corporate Gifting',
      items,
      packagingOptionId:
        hamperData.packaging?.optionId || hamperData.packagingOptionId || 'kraft-eco-box',
      greetingCardMessage: hamperData.greetingCardMessage || '',
      logoUrl: hamperData.logoUrl || '',
      source: hamperData.source || 'manual',
      suggestedQuantity: suggestedQuantity || prev.suggestedQuantity || 100,
    }));
  }, []);

  const addItem = useCallback((product, qty = 1) => {
    setDraft((prev) => {
      const existing = prev.items.find((i) => i.product._id === product._id);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.product._id === product._id
              ? { ...i, quantity: Math.min(50, i.quantity + qty) }
              : i
          ),
        };
      }
      return {
        ...prev,
        items: [...prev.items, { product, quantity: Math.max(1, qty) }],
      };
    });
  }, []);

  const updateItemQty = useCallback((productId, quantity) => {
    const qty = Number(quantity);
    setDraft((prev) => {
      if (qty <= 0) {
        return { ...prev, items: prev.items.filter((i) => i.product._id !== productId) };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.product._id === productId ? { ...i, quantity: Math.min(50, qty) } : i
        ),
      };
    });
  }, []);

  const removeItem = useCallback((productId) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.product._id !== productId),
    }));
  }, []);

  const updateField = useCallback((field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const clearDraft = useCallback(() => {
    setDraft(DEFAULT_DRAFT);
  }, []);

  return (
    <HamperDraftContext.Provider
      value={{
        draft,
        loadHamper,
        addItem,
        updateItemQty,
        removeItem,
        updateField,
        clearDraft,
      }}
    >
      {children}
    </HamperDraftContext.Provider>
  );
}

export function useHamperDraft() {
  const ctx = useContext(HamperDraftContext);
  if (!ctx) throw new Error('useHamperDraft must be used within HamperDraftProvider');
  return ctx;
}
