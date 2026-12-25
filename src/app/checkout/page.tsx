import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import {
  CheckoutClient,
  type CheckoutPrefill,
  type SavedAddressOption,
} from "@/components/checkout/checkout-client";
import { getDb } from "@/db";
import { customerAddresses, orders } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getLiveDeliveryDateOptions } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout Pesanan",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  let prefill: CheckoutPrefill | null = null;
  let savedAddresses: SavedAddressOption[] = [];
  const deliveryOptions = await getLiveDeliveryDateOptions(6).catch(() => []);

  if (process.env.DATABASE_URL) {
    try {
      const session = await getSession();
      if (session) {
        const db = getDb();
        const [addrRows, [lastOrder]] = await Promise.all([
          db
            .select()
            .from(customerAddresses)
            .where(eq(customerAddresses.userId, session.user.id))
            .orderBy(desc(customerAddresses.isDefault), desc(customerAddresses.createdAt)),
          db
            .select()
            .from(orders)
            .where(eq(orders.userId, session.user.id))
            .orderBy(desc(orders.orderedAt))
            .limit(1),
        ]);

        savedAddresses = addrRows.map((a) => ({
          id: a.id,
          label: a.label,
          recipientName: a.recipientName,
          recipientPhone: a.recipientPhone,
          address: a.address,
          district: a.district ?? "",
          city: a.city,
          province: a.province,
          postalCode: a.postalCode,
          lat: a.lat ?? undefined,
          lng: a.lng ?? undefined,
        }));

        const primaryAddr = savedAddresses[0];
        prefill = {
          customerName:
            primaryAddr?.recipientName ||
            lastOrder?.customerName ||
            session.user.name,
          customerPhone:
            primaryAddr?.recipientPhone ||
            lastOrder?.customerPhone ||
            (session.user as { phone?: string | null }).phone ||
            "",
          customerEmail: lastOrder?.customerEmail || session.user.email,
          address: primaryAddr?.address || lastOrder?.shippingAddress.address || "",
          district:
            primaryAddr?.district || lastOrder?.shippingAddress.district || "",
          city: primaryAddr?.city || lastOrder?.shippingAddress.city || "",
          province:
            primaryAddr?.province || lastOrder?.shippingAddress.province || "",
          postalCode:
            primaryAddr?.postalCode || lastOrder?.shippingAddress.postalCode || "",
          lat: primaryAddr?.lat ?? lastOrder?.shippingAddress.lat,
          lng: primaryAddr?.lng ?? lastOrder?.shippingAddress.lng,
        };
      }
    } catch {
      prefill = null;
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#163d28]">
            Checkout Pengiriman Segar
          </h1>
          <p className="text-xs md:text-sm text-[#3f5f4b] mt-1">
            Pilih area pengiriman Bali Instant atau Paxel Cold-Chain untuk luar kota.
          </p>
        </div>
        <CheckoutClient
          prefill={prefill}
          savedAddresses={savedAddresses}
          initialDeliveryOptions={deliveryOptions}
        />
      </main>
      <StoreFooter />
    </div>
  );
}
