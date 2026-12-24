"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function DevPaymentSimulator({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function simulate(status: "paid" | "failed") {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/mock-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, status }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Simulasi gagal.");
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-dashed border-sky-300 bg-sky-50 p-4 space-y-3">
      <div className="text-xs text-sky-900">
        <strong>Simulasi Pembayaran Lokal:</strong> Pilih hasil pembayaran untuk menguji pembaruan status pesanan dan stok.
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={loading}
          onClick={() => simulate("paid")}
        >
          Simulasi Bayar QRIS Sukses
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={loading}
          onClick={() => simulate("failed")}
        >
          Simulasi Bayar Gagal (Kembalikan Stok)
        </Button>
      </div>
    </div>
  );
}
