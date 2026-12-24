export const COLD_PACKAGING_FEE_IDR = 10000;
export const ORDER_RESERVATION_MINUTES = 45;
export const MAX_BALI_INSTANT_DISTANCE_KM = 55;
export const INSTANT_CUTOFF_HOUR_WITA = 12;

export function getPickupCutoffNotice(): string {
  // Waktu saat ini dalam WITA (UTC+8)
  const witaHour = (new Date().getUTCHours() + 8) % 24;
  if (witaHour >= INSTANT_CUTOFF_HOUR_WITA) {
    return `Order setelah pukul ${INSTANT_CUTOFF_HOUR_WITA}:00 WITA akan dipanen & dikirim besok pagi agar kesegaran maksimal.`;
  }
  return `Order sebelum pukul ${INSTANT_CUTOFF_HOUR_WITA}:00 WITA diproses untuk pengiriman hari ini.`;
}
