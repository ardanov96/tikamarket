"use client";

import { useEffect, useRef } from "react";
import { trackPurchase } from "@/lib/analytics/pixel";

export function PurchasePixelTracker({
  orderNumber,
  valueIdr,
  shippingIdr,
}: {
  orderNumber: string;
  valueIdr: number;
  shippingIdr: number;
}) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    trackPurchase({ orderNumber, valueIdr, shippingIdr });
  }, [orderNumber, valueIdr, shippingIdr]);

  return null;
}
