import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface InquiryCartItem {
  id: string;
  source: "tools" | "selector" | "cad" | "stock" | "product";
  grade: string;
  product: string;
  size: string;
  rating: string;
  facing: string;
  cutLength: string;
  quantity: string;
  unit: string;
  unitWeightKg?: number | undefined;
  totalWeightKg?: number | undefined;
  partCode?: string | undefined;
}

interface InquiryCartContextValue {
  items: InquiryCartItem[];
  count: number;
  totalWeightKg: number;
  addItem: (item: Omit<InquiryCartItem, "id">) => void;
  updateItem: (id: string, patch: Partial<InquiryCartItem>) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "trishul_inquiry_cart_v1";

const InquiryCartContext = createContext<InquiryCartContextValue | null>(null);

export function InquiryCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<InquiryCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  const addItem = (item: Omit<InquiryCartItem, "id">) => {
    setItems((prev) => [
      ...prev,
      {
        ...item,
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<InquiryCartItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalWeightKg = items.reduce((sum, item) => sum + (Number(item.totalWeightKg) || 0), 0);

  return (
    <InquiryCartContext.Provider
      value={{
        items,
        count: items.length,
        totalWeightKg,
        addItem,
        updateItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </InquiryCartContext.Provider>
  );
}

export function useInquiryCart(): InquiryCartContextValue {
  const ctx = useContext(InquiryCartContext);
  if (!ctx) {
    return {
      items: [],
      count: 0,
      totalWeightKg: 0,
      addItem: () => {},
      updateItem: () => {},
      removeItem: () => {},
      clearCart: () => {},
    };
  }
  return ctx;
}
