export interface DeliveryDateOption {
  date: string; // YYYY-MM-DD (WITA)
  label: string;
  isSameDay: boolean;
  remainingSlots?: number;
}

export interface DeliveryScheduleConfig {
  cutoffHourWita?: number;
  closedDates?: string[];
  maxDailyOrders?: number; // 0 = tanpa batas
  bookedCountsByDate?: Record<string, number>;
}

const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;

function getWitaParts(now: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  dayOfWeek: number;
} {
  const shifted = new Date(now.getTime() + WITA_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    dayOfWeek: shifted.getUTCDay(), // 0 = Minggu
  };
}

function formatDateYmd(utcMidnight: Date): string {
  return utcMidnight.toISOString().slice(0, 10);
}

/**
 * Menghasilkan daftar hari kirim operasional (Senin–Sabtu) dari Pupuan, Bali,
 * memperhitungkan jam cutoff WITA, tanggal libur kebun, dan kuota harian.
 */
export function getAvailableDeliveryDates(
  now: Date = new Date(),
  count = 6,
  config: DeliveryScheduleConfig = {},
): DeliveryDateOption[] {
  const cutoffHour = config.cutoffHourWita ?? 12;
  const closedSet = new Set(config.closedDates ?? []);
  const maxDaily = config.maxDailyOrders ?? 0;
  const bookedMap = config.bookedCountsByDate ?? {};

  const wita = getWitaParts(now);
  const startOffset = wita.hour < cutoffHour ? 0 : 1;
  const baseUtc = Date.UTC(wita.year, wita.month, wita.day);
  const options: DeliveryDateOption[] = [];

  for (let offset = startOffset; options.length < count && offset < 21; offset++) {
    const candidate = new Date(baseUtc + offset * 86400_000);
    if (candidate.getUTCDay() === 0) continue; // Minggu kebun libur

    const ymd = formatDateYmd(candidate);
    if (closedSet.has(ymd)) continue;

    let remainingSlots: number | undefined;
    if (maxDaily > 0) {
      const booked = bookedMap[ymd] ?? 0;
      remainingSlots = Math.max(0, maxDaily - booked);
      if (remainingSlots <= 0) continue;
    }

    const formatted = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(candidate);

    const prefix =
      offset === 0 ? "Hari Ini · " : offset === 1 ? "Besok · " : "";

    options.push({
      date: ymd,
      label: `${prefix}${formatted}`,
      isSameDay: offset === 0,
      remainingSlots,
    });
  }

  return options;
}

export function isValidScheduledDate(
  dateStr: string,
  now: Date = new Date(),
  config: DeliveryScheduleConfig = {},
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const validDates = getAvailableDeliveryDates(now, 14, config);
  return validDates.some((d) => d.date === dateStr);
}

export function formatScheduledDateLabel(dateStr?: string | null): string | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}
