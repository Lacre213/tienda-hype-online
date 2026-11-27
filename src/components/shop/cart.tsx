"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Availability, Section } from "@/lib/types";

export type CartItem = {
  key: string;
  product_id: string;
  slug: string;
  section: Section;
  name: string;
  brand: string | null;
  image: string | null;
  price: number | null;
  availability: Availability;
  size: string | null;
  color: string | null;
  sizes: string[];
  colors: string[];
  quantity: number;
};

type CartCtx = {
  items: CartItem[];
  ready: boolean;
  count: number;
  add: (item: Omit<CartItem, "key" | "quantity">, qty?: number) => void;
  update: (key: string, patch: Partial<Pick<CartItem, "quantity" | "size" | "color">>) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const STORAGE_KEY = "hype-cart-v1";

function makeKey(i: { product_id: string; size: string | null; color: string | null }) {
  return `${i.product_id}|${i.size ?? ""}|${i.color ?? ""}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* almacenamiento no disponible */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignorar */
    }
  }, [items, ready]);

  const add = useCallback<CartCtx["add"]>((item, qty = 1) => {
    setItems((prev) => {
      const key = makeKey(item);
      const found = prev.find((p) => p.key === key);
      if (found) return prev.map((p) => (p.key === key ? { ...p, quantity: Math.min(20, p.quantity + qty) } : p));
      return [...prev, { ...item, key, quantity: qty }];
    });
  }, []);

  const update = useCallback<CartCtx["update"]>((key, patch) => {
    setItems((prev) => {
      const next = prev.map((p) => {
        if (p.key !== key) return p;
        const merged = { ...p, ...patch, quantity: Math.max(1, Math.min(20, patch.quantity ?? p.quantity)) };
        return { ...merged, key: makeKey(merged) };
      });
      // Si al cambiar talla/color coincide con otra línea, se combinan
      const map = new Map<string, CartItem>();
      next.forEach((i) => {
        const ex = map.get(i.key);
        map.set(i.key, ex ? { ...ex, quantity: Math.min(20, ex.quantity + i.quantity) } : i);
      });
      return [...map.values()];
    });
  }, []);

  const remove = useCallback((key: string) => setItems((prev) => prev.filter((p) => p.key !== key)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, ready, count: items.reduce((a, b) => a + b.quantity, 0), add, update, remove, clear }),
    [items, ready, add, update, remove, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fuera de CartProvider");
  return c;
}

/* Enlaces privados guardados en este dispositivo (solicitudes y pedidos) */
const TOKENS_KEY = "hype-tokens-v1";
type Tokens = { requests: string[]; orders: string[]; chat?: string };

export function readTokens(): Tokens {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    if (raw) return { requests: [], orders: [], ...JSON.parse(raw) };
  } catch {
    /* ignorar */
  }
  return { requests: [], orders: [] };
}

export function saveToken(kind: "requests" | "orders", token: string) {
  const t = readTokens();
  if (!t[kind].includes(token)) t[kind] = [token, ...t[kind]].slice(0, 50);
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(t));
  } catch {
    /* ignorar */
  }
}

export function saveChatToken(token: string | undefined) {
  const t = readTokens();
  t.chat = token;
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(t));
  } catch {
    /* ignorar */
  }
}
