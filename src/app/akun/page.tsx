import type { Metadata } from "next";
import { desc, eq, inArray, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { StoreNavbar } from "@/components/layout/store-navbar";
import { StoreFooter } from "@/components/layout/store-footer";
import {
  CustomerPortalClient,
  type PortalOrderRow,
} from "@/components/account/customer-portal-client";
import { getDb } from "@/db";
import {
  customerAddresses,
  orders,
  orderItems,
  productImages,
  products,
  productVariants,
  type CustomerAddress,
} from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getProductWholesaleTiers } from "@/lib/wholesale";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Akun & Riwayat Pesanan",
  robots: { index: false, follow: false },
};

export default async function CustomerAccountPage() {
  if (!process.env.DATABASE_URL) {
    redirect("/");
  }

  const session = await getSession();
  if (!session) {
    redirect("/login?callbackUrl=/akun");
  }

  const db = getDb();
  const [orderRows, addressRows]: [
    Array<typeof orders.$inferSelect>,
    CustomerAddress[],
  ] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(
        session.user.email
          ? or(
              eq(orders.userId, session.user.id),
              eq(orders.customerEmail, session.user.email),
            )
          : eq(orders.userId, session.user.id),
      )
      .orderBy(desc(orders.orderedAt))
      .limit(30),
    db
      .select()
      .from(customerAddresses)
      .where(eq(customerAddresses.userId, session.user.id))
      .orderBy(desc(customerAddresses.createdAt)),
  ]);

  let portalOrders: PortalOrderRow[] = [];

  if (orderRows.length > 0) {
    const orderIds = orderRows.map((o) => o.id);
    const allItems = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const prodIds = Array.from(
      new Set(
        allItems
          .map((i) => i.productId)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const [prodRows, varRows, imgRows] =
      prodIds.length > 0
        ? await Promise.all([
            db.select().from(products).where(inArray(products.id, prodIds)),
            db
              .select()
              .from(productVariants)
              .where(inArray(productVariants.productId, prodIds)),
            db
              .select()
              .from(productImages)
              .where(inArray(productImages.productId, prodIds)),
          ])
        : [[], [], []];

    const prodMap = new Map(prodRows.map((p) => [p.id, p]));
    const varMap = new Map(varRows.map((v) => [v.id, v]));
    const imgMap = new Map<string, string>();
    for (const img of imgRows) {
      if (!imgMap.has(img.productId)) imgMap.set(img.productId, img.url);
    }

    portalOrders = orderRows.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      orderedAt: o.orderedAt.toISOString(),
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalIdr: o.totalIdr,
      courierCode: o.courierCode,
      courierService: o.courierService,
      trackingNumber: o.trackingNumber,
      scheduledDeliveryDate: o.scheduledDeliveryDate,
      city: o.shippingAddress.city,
      province: o.shippingAddress.province,
      items: allItems
        .filter((i) => i.orderId === o.id)
        .map((i) => {
          const prod = i.productId ? prodMap.get(i.productId) : undefined;
          const variant = i.variantId ? varMap.get(i.variantId) : undefined;
          const active =
            prod && prod.status === "active" && (!i.variantId || variant);
          const stock = active
            ? variant
              ? variant.stock
              : prod.stock
            : 0;

          return {
            id: i.id,
            productName: i.productName,
            variantName: i.variantName,
            quantity: i.quantity,
            unitPriceIdr: i.unitPriceIdr,
            reorderItem: active
              ? {
                  cartKey: variant
                    ? `variant:${variant.id}`
                    : `product:${prod.id}`,
                  productId: prod.id,
                  variantId: variant?.id ?? null,
                  slug: prod.slug,
                  name: prod.name,
                  variantName: variant?.name ?? null,
                  sku: variant ? variant.sku : prod.sku,
                  image: imgMap.get(prod.id) ?? "/images/manggis-pupuan.jpg",
                  priceIdr: variant ? variant.priceIdr : prod.basePriceIdr,
                  wholesaleTiers: getProductWholesaleTiers(prod.metadata),
                  weightGrams: variant ? variant.weightGrams : prod.weightGrams,
                  packagingWeightGrams: prod.packagingWeightGrams,
                  requiresColdPackaging: prod.requiresColdPackaging,
                  storageType: prod.storageType,
                  shelfLifeDays: prod.shelfLifeDays,
                  allowedCourierSegments: prod.allowedCourierSegments,
                  stock,
                }
              : null,
          };
        }),
    }));
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10">
        <CustomerPortalClient
          user={{
            name: session.user.name,
            email: session.user.email,
            role: (session.user as { role?: string }).role ?? "customer",
          }}
          orders={portalOrders}
          initialAddresses={addressRows}
        />
      </main>
      <StoreFooter />
    </div>
  );
}
