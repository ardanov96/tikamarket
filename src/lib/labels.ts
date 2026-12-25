export const STORAGE_LABELS: Record<string, string> = {
  ambient: "Suhu Ruang",
  chiller: "Dingin (Chiller)",
  frozen: "Beku (Frozen)",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  new: "Baru",
  confirmed: "Dikonfirmasi",
  packed: "Dikemas",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Dibatalkan",
  returned: "Dikembalikan",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Bayar",
  paid: "Lunas",
  refunded: "Dikembalikan",
  failed: "Gagal / Batal",
};

export const CHANNEL_LABELS: Record<string, string> = {
  webstore: "Website",
  paxel_market: "Paxel Market",
  tokopedia: "Tokopedia",
  shopee: "Shopee",
  tiktok: "TikTok Shop",
  whatsapp: "WhatsApp",
  manual: "Manual",
};

export const PRODUCT_STATUS_LABELS: Record<string, string> = {
  active: "Aktif",
  draft: "Draft",
  archived: "Arsip",
};

export const CLAIM_ISSUE_LABELS: Record<string, string> = {
  damaged: "Kemasan / Produk Rusak",
  melted_not_cold: "Tidak Dingin / Mencair",
  rotten: "Busuk / Tidak Layak Konsumsi",
  missing_item: "Item Kurang / Salah Kirim",
  other: "Kendala Lainnya",
};

export const CLAIM_RESOLUTION_LABELS: Record<string, string> = {
  refund: "Refund Dana",
  reship: "Kirim Pengganti",
  voucher: "Ganti Voucher Belanja",
};

export const CLAIM_STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Tinjauan",
  approved_refund: "Disetujui · Refund",
  approved_reship: "Disetujui · Kirim Ulang",
  rejected: "Ditolak",
};
