"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StorageType } from "@/lib/shipping/base";
import type { WholesaleTier } from "@/lib/wholesale";

export interface CartItem {
  cartKey: string;
  productId: string;
  variantId?: string | null;
  slug: string;
  name: string;
  variantName?: string | null;
  sku: string;
  image: string;
  priceIdr: number;
  wholesaleTiers?: WholesaleTier[];
  weightGrams: number;
  packagingWeightGrams: number;
  requiresColdPackaging: boolean;
  storageType: StorageType;
  shelfLifeDays: number;
  allowedCourierSegments: Array<"local_instant" | "domestic_perishable">;
  stock: number;
  quantity: number;
}

export interface ValidatedCartItemResult {
  cartKey: string;
  priceIdr?: number;
  wholesaleTiers?: WholesaleTier[];
  stock?: number;
  weightGrams?: number;
  packagingWeightGrams?: number;
  requiresColdPackaging?: boolean;
  storageType?: StorageType;
  shelfLifeDays?: number;
  allowedCourierSegments?: Array<"local_instant" | "domestic_perishable">;
  allowedQty: number;
  available: boolean;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  syncFromValidation: (validated: ValidatedCartItemResult[]) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.cartKey === item.cartKey);
          if (existing) {
            const nextQty = Math.min(existing.quantity + quantity, item.stock);
            return {
              isOpen: true,
              items: state.items.map((i) =>
                i.cartKey === item.cartKey
                  ? { ...i, ...item, quantity: Math.max(1, nextQty) }
                  : i,
              ),
            };
          }
          const initialQty = Math.min(Math.max(1, quantity), item.stock);
          if (initialQty <= 0) return state;
          return {
            isOpen: true,
            items: [...state.items, { ...item, quantity: initialQty }],
          };
        }),
      updateQuantity: (cartKey, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((i) => i.cartKey !== cartKey),
            };
          }
          return {
            items: state.items.map((i) =>
              i.cartKey === cartKey
                ? { ...i, quantity: Math.min(quantity, i.stock) }
                : i,
            ),
          };
        }),
      removeItem: (cartKey) =>
        set((state) => ({
          items: state.items.filter((i) => i.cartKey !== cartKey),
        })),
      syncFromValidation: (validated) =>
        set((state) => {
          const map = new Map(validated.map((v) => [v.cartKey, v]));
          const nextItems: CartItem[] = [];
          for (const item of state.items) {
            const v = map.get(item.cartKey);
            if (!v || !v.available || v.allowedQty <= 0) continue;
            nextItems.push({
              ...item,
              priceIdr: v.priceIdr ?? item.priceIdr,
              wholesaleTiers: v.wholesaleTiers ?? item.wholesaleTiers,
              stock: v.stock ?? item.stock,
              weightGrams: v.weightGrams ?? item.weightGrams,
              packagingWeightGrams:
                v.packagingWeightGrams ?? item.packagingWeightGrams,
              requiresColdPackaging:
                v.requiresColdPackaging ?? item.requiresColdPackaging,
              storageType: v.storageType ?? item.storageType,
              shelfLifeDays: v.shelfLifeDays ?? item.shelfLifeDays,
              allowedCourierSegments:
                v.allowedCourierSegments ?? item.allowedCourierSegments,
              quantity: v.allowedQty,
            });
          }
          return { items: nextItems };
        }),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "tika-farms-cart-v1",
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
