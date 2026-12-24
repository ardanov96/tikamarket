import { requireAdminSession } from "@/lib/admin-auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminSession();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#eff5f0] text-[#163d28]">
      <AdminSidebar userName={session?.user.name} />
      <main className="flex-1 p-5 lg:p-8 overflow-x-hidden">{children}</main>
    </div>
  );
}
