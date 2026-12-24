import { eq, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function requireAdminSession() {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  const session = await getSession();
  if (!session) {
    redirect("/login?callbackUrl=/admin");
  }

  const role = (session.user as { role?: string }).role ?? "customer";
  if (role === "admin" || role === "staff") {
    return session;
  }

  // Bootstrap otomatis: jika belum ada admin sama sekali, jadikan user pertama sebagai admin.
  const db = getDb();
  const [adminRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .where(inArray(users.role, ["admin", "staff"]));

  if (Number(adminRow?.count ?? 0) === 0) {
    await db
      .update(users)
      .set({ role: "admin" })
      .where(eq(users.id, session.user.id));
    return session;
  }

  redirect("/");
}

export async function assertAdminSession() {
  const session = await getSession();
  if (!session) {
    throw new Error("Sesi berakhir. Silakan login kembali.");
  }

  const role = (session.user as { role?: string }).role ?? "customer";
  if (role !== "admin" && role !== "staff") {
    throw new Error("Akses ditolak. Hanya admin/staff yang diizinkan.");
  }

  return session;
}
