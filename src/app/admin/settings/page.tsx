import { getStoreSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getStoreSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pengaturan Operasional &amp; Kuota Kebun
        </h1>
        <p className="text-sm text-[#3f5f4b]">
          Atur jam cutoff panen WITA, kapasitas order harian, dan jadwal libur hari raya agar operasional kebun terkendali.
        </p>
      </div>
      <SettingsForm initialSettings={settings} />
    </div>
  );
}
