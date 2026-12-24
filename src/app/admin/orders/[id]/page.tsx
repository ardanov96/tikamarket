import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/db";
import { orders, orderItems, orderStatusHistory } from "@/db/schema";
import { OrderDetailClient } from "@/components/admin/order-detail-client";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!process.env.DATABASE_URL) {
    notFound();
  }

  const { id } = await params;
  const db = getDb();

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) {
    notFound();
  }

  const [items, history] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(asc(orderStatusHistory.createdAt)),
  ]);

  return (
    <div className="space-y-4">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28] print:hidden"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Kembali ke Daftar Pesanan
      </Link>
      <OrderDetailClient order={order} items={items} history={history} />
    </div>
  );
}
