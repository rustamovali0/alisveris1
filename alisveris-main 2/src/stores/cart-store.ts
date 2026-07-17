"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  listingId: string;
  storeId: string;
  storeName: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  remove: (listingId: string) => void;
  setQuantity: (listingId: string, quantity: number) => void;
  clearStore: (storeId: string) => void;
  clear: () => void;
  totalCount: () => number;
  totalPrice: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((current) => current.listingId === item.listingId);
          if (existing) {
            return {
              items: state.items.map((current) =>
                current.listingId === item.listingId
                  ? { ...current, quantity: current.quantity + quantity }
                  : current,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity }] };
        }),
      remove: (listingId) =>
        set((state) => ({ items: state.items.filter((item) => item.listingId !== listingId) })),
      setQuantity: (listingId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((item) => item.listingId !== listingId)
              : state.items.map((item) =>
                  item.listingId === listingId ? { ...item, quantity } : item,
                ),
        })),
      clearStore: (storeId) =>
        set((state) => ({ items: state.items.filter((item) => item.storeId !== storeId) })),
      clear: () => set({ items: [] }),
      totalCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: () => get().items.reduce((sum, item) => sum + item.quantity * item.price, 0),
    }),
    {
      name: "alisveris-cart-v1",
    },
  ),
);

/** items-i mağaza üzrə qruplaşdırır — checkout hər mağaza üçün ayrı sifariş yaradır. */
export function groupCartByStore(items: CartItem[]) {
  const map = new Map<string, { storeId: string; storeName: string; items: CartItem[] }>();
  for (const item of items) {
    const group = map.get(item.storeId);
    if (group) group.items.push(item);
    else map.set(item.storeId, { storeId: item.storeId, storeName: item.storeName, items: [item] });
  }
  return Array.from(map.values());
}
