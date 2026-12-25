"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackViewItem(item: {
  id: string;
  name: string;
  category: string;
  priceIdr: number;
}) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "view_item", {
    currency: "IDR",
    value: item.priceIdr,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        item_category: item.category,
        price: item.priceIdr,
      },
    ],
  });
  window.fbq?.("track", "ViewContent", {
    content_ids: [item.id],
    content_name: item.name,
    content_category: item.category,
    content_type: "product",
    currency: "IDR",
    value: item.priceIdr,
  });
}

export function trackAddToCart(item: {
  id: string;
  name: string;
  priceIdr: number;
  quantity: number;
}) {
  if (typeof window === "undefined") return;
  const value = item.priceIdr * item.quantity;
  window.gtag?.("event", "add_to_cart", {
    currency: "IDR",
    value,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        price: item.priceIdr,
        quantity: item.quantity,
      },
    ],
  });
  window.fbq?.("track", "AddToCart", {
    content_ids: [item.id],
    content_name: item.name,
    content_type: "product",
    currency: "IDR",
    value,
  });
}

export function trackBeginCheckout(input: {
  valueIdr: number;
  itemCount: number;
}) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "begin_checkout", {
    currency: "IDR",
    value: input.valueIdr,
  });
  window.fbq?.("track", "InitiateCheckout", {
    currency: "IDR",
    value: input.valueIdr,
    num_items: input.itemCount,
  });
}

export function trackPurchase(input: {
  orderNumber: string;
  valueIdr: number;
  shippingIdr: number;
}) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "purchase", {
    transaction_id: input.orderNumber,
    currency: "IDR",
    value: input.valueIdr,
    shipping: input.shippingIdr,
  });
  window.fbq?.("track", "Purchase", {
    content_type: "product",
    currency: "IDR",
    value: input.valueIdr,
  });
}
