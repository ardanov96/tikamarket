"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { EffectiveStoreSettings } from "@/lib/settings";
import { updateStoreSettingsAction } from "@/app/admin/settings/actions";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Textarea } from "@/components/ui/form-controls";

export function SettingsForm({
  initialSettings,
}: {
  initialSettings: EffectiveStoreSettings;
}) {
  const router = useRouter();
  const [cutoffHourWita, setCutoffHourWita] = useState(
    String(initialSettings.cutoffHourWita),
  );
  const [maxDailyOrders, setMaxDailyOrders] = useState(
    String(initialSettings.maxDailyOrders),
  );
  const [closedDatesRaw, setClosedDatesRaw] = useState(
    initialSettings.closedDates.join("\n"),
  );
  const [announcementText, setAnnouncementText] = useState(
    initialSettings.announcementText,
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateStoreSettingsAction({
        cutoffHourWita: Number(cutoffHourWita) || 12,
        maxDailyOrders: Number(maxDailyOrders) || 0,
        closedDatesRaw,
        announcementText,
      });
      setFeedback("Pengaturan operasional kebun berhasil disimpan.");
      router.refresh();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#c9dccd] bg-white p-6 space-y-5 max-w-2xl"
    >
      {feedback && (
        <div className="rounded-lg border border-[#bfd4c3] bg-[#e2efe4] px-4 py-2.5 text-xs font-medium text-[#163d28]">
          {feedback}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel>Jam Cutoff Kirim Hari Sama (WITA)</FieldLabel>
          <Input
            type="number"
            min={6}
            max={20}
            required
            value={cutoffHourWita}
            onChange={(e) => setCutoffHourWita(e.target.value)}
          />
          <p className="text-[11px] text-[#4b6b56] mt-1">
            Order setelah jam ini otomatis diarahkan ke panen hari kerja berikutnya (default 12 = 12:00 WITA).
          </p>
        </div>

        <div>
          <FieldLabel>Kuota Maksimal Order per Hari</FieldLabel>
          <Input
            type="number"
            min={0}
            max={1000}
            required
            value={maxDailyOrders}
            onChange={(e) => setMaxDailyOrders(e.target.value)}
          />
          <p className="text-[11px] text-[#4b6b56] mt-1">
            Isi 0 jika tanpa batas. Jika slot penuh, tanggal tersebut otomatis ditutup di halaman checkout.
          </p>
        </div>
      </div>

      <div>
        <FieldLabel>
          Tanggal Libur Kebun / Hari Raya Bali (format YYYY-MM-DD, pisah baris atau koma)
        </FieldLabel>
        <Textarea
          rows={4}
          value={closedDatesRaw}
          onChange={(e) => setClosedDatesRaw(e.target.value)}
          placeholder={"2026-03-19\n2026-12-25"}
          className="font-mono text-xs"
        />
        <p className="text-[11px] text-[#4b6b56] mt-1">
          Hari Minggu sudah otomatis libur. Masukkan tanggal khusus (mis. Nyepi, Galungan, Kuningan) agar tidak bisa dipilih saat checkout.
        </p>
      </div>

      <div>
        <FieldLabel>Catatan Pengumuman Promo / Operasional (opsional)</FieldLabel>
        <Input
          value={announcementText}
          onChange={(e) => setAnnouncementText(e.target.value)}
          placeholder="Contoh: Gunakan kode PUPUANSEGAR untuk potongan Rp 15.000!"
        />
      </div>

      <Button type="submit" variant="harvest" disabled={saving}>
        <Save className="w-4 h-4" />
        {saving ? "Menyimpan..." : "Simpan Pengaturan Toko"}
      </Button>
    </form>
  );
}
