import type { ProductReview } from "@/db/schema";

export interface SampleReviewSeedItem {
  productSlug: string;
  sampleProductId: string;
  orderSlot: 1 | 2 | 3;
  reviewerName: string;
  reviewerCity: string;
  courierLabel: string;
  rating: number;
  comment: string;
  daysAgo: number;
}

export const SAMPLE_REVIEW_ORDERS: Array<{
  slot: 1 | 2 | 3;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  province: string;
  postalCode: string;
  courierCode: string;
  courierService: string;
}> = [
  {
    slot: 1,
    orderNumber: "TF-SEED-REV-01",
    customerName: "Rina Kartika",
    customerPhone: "081234560001",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    postalCode: "12190",
    courierCode: "paxel",
    courierService: "Next-Day",
  },
  {
    slot: 2,
    orderNumber: "TF-SEED-REV-02",
    customerName: "Made Wijaya",
    customerPhone: "081234560002",
    city: "Denpasar",
    province: "Bali",
    postalCode: "80234",
    courierCode: "gosend",
    courierService: "Instant",
  },
  {
    slot: 3,
    orderNumber: "TF-SEED-REV-03",
    customerName: "Dimas Pratama",
    customerPhone: "081234560003",
    city: "Surabaya",
    province: "Jawa Timur",
    postalCode: "60241",
    courierCode: "paxel",
    courierService: "Next-Day",
  },
];

export const SAMPLE_REVIEW_ITEMS: SampleReviewSeedItem[] = [
  // 1. Manggis Organik Pupuan Grade A
  {
    productSlug: "manggis-organik-pupuan-grade-a",
    sampleProductId: "sample-prod-1",
    orderSlot: 1,
    reviewerName: "Rina Kartika",
    reviewerCity: "Jakarta Selatan",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Sampai Jakarta dalam kondisi masih dingin karena dikemas thermal bag + ice gel. Kulit manggis mulus, isinya manis segar tidak ada yang keras.",
    daysAgo: 2,
  },
  {
    productSlug: "manggis-organik-pupuan-grade-a",
    sampleProductId: "sample-prod-1",
    orderSlot: 2,
    reviewerName: "Made Wijaya",
    reviewerCity: "Denpasar",
    courierLabel: "GOSEND (Instant)",
    rating: 5,
    comment:
      "Pesan jam 9 pagi, sore sudah tiba di rumah. Manggisnya rata besar, putih bersih, dan masih ada getah kuning segar khas petikan pagi.",
    daysAgo: 5,
  },
  {
    productSlug: "manggis-organik-pupuan-grade-a",
    sampleProductId: "sample-prod-1",
    orderSlot: 3,
    reviewerName: "Larasati Putri",
    reviewerCity: "Surabaya",
    courierLabel: "PAXEL (Next-Day)",
    rating: 4,
    comment:
      "Total dapat 9 buah untuk keranjang 1 kg. Rasanya manis sedikit asam segar, kemasan rapi dan aman sampai Surabaya.",
    daysAgo: 9,
  },

  // 2. Durian Kane Pupuan Kupas Beku
  {
    productSlug: "durian-kane-pupuan-kupas-beku",
    sampleProductId: "sample-prod-2",
    orderSlot: 1,
    reviewerName: "Hendra Gunawan",
    reviewerCity: "Jakarta Barat",
    courierLabel: "PAXEL (Frozen)",
    rating: 5,
    comment:
      "Sudah kedua kali order durian Kane ke Jakarta. Tiba masih beku keras, setelah dicairkan sebentar teksturnya creamy tebal dan manis legit.",
    daysAgo: 1,
  },
  {
    productSlug: "durian-kane-pupuan-kupas-beku",
    sampleProductId: "sample-prod-2",
    orderSlot: 2,
    reviewerName: "Dewi Lestari",
    reviewerCity: "Canggu, Badung",
    courierLabel: "GOSEND (Instant)",
    rating: 5,
    comment:
      "Biji kecil daging tebal khas Kane Pupuan. Praktis tinggal santap tanpa repot kupas kulit duriannya.",
    daysAgo: 4,
  },
  {
    productSlug: "durian-kane-pupuan-kupas-beku",
    sampleProductId: "sample-prod-2",
    orderSlot: 3,
    reviewerName: "Nadia Kusuma",
    reviewerCity: "Tangerang Selatan",
    courierLabel: "PAXEL (Frozen)",
    rating: 5,
    comment:
      "Thermal bag rapat, 2 ice gel masih dingin beku waktu paket dibuka. Aroma duriannya langsung terasa wangi.",
    daysAgo: 8,
  },

  // 3. Alpukat Mentega Pupuan Segar
  {
    productSlug: "alpukat-mentega-pupuan-segar",
    sampleProductId: "sample-prod-3",
    orderSlot: 1,
    reviewerName: "Sinta Permata",
    reviewerCity: "Bandung",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Dikirim masih mengkal aman tanpa penyok. Saya diamkan 2 hari di suhu ruang sesuai panduan blog, pas dibelah kuning pekat dan pulen banget.",
    daysAgo: 3,
  },
  {
    productSlug: "alpukat-mentega-pupuan-segar",
    sampleProductId: "sample-prod-3",
    orderSlot: 2,
    reviewerName: "Agus Pratama",
    reviewerCity: "Denpasar",
    courierLabel: "GRAB (Instant)",
    rating: 4,
    comment:
      "1 kg isi 3 buah besar. Matangnya merata di hari ketiga, tidak berserat sama sekali dan gurih buat jus atau dimakan langsung.",
    daysAgo: 6,
  },
  {
    productSlug: "alpukat-mentega-pupuan-segar",
    sampleProductId: "sample-prod-3",
    orderSlot: 3,
    reviewerName: "Fajar Nugroho",
    reviewerCity: "Bekasi",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Semua 3 buah matang sempurna tanpa bintik hitam. Bakal langganan tiap minggu untuk menu sarapan.",
    daysAgo: 11,
  },

  // 4. Kopi Robusta Pupuan Fresh Roast
  {
    productSlug: "kopi-robusta-pupuan-fresh-roast-250g",
    sampleProductId: "sample-prod-4",
    orderSlot: 1,
    reviewerName: "Bagus Satria",
    reviewerCity: "Yogyakarta",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Body tebal dan aftertaste cokelat gelapnya keluar banget pas diseduh V60 maupun dibuat es kopi susu gula aren. Wangi fresh roast terasa waktu kemasan dibuka.",
    daysAgo: 2,
  },
  {
    productSlug: "kopi-robusta-pupuan-fresh-roast-250g",
    sampleProductId: "sample-prod-4",
    orderSlot: 2,
    reviewerName: "Kadek Ari",
    reviewerCity: "Ubud, Gianyar",
    courierLabel: "GOSEND (Instant)",
    rating: 5,
    comment:
      "Langganan buat stok kafe kecil kami. Varian biji utuh konsisten matangnya dan tidak bau asap.",
    daysAgo: 7,
  },
  {
    productSlug: "kopi-robusta-pupuan-fresh-roast-250g",
    sampleProductId: "sample-prod-4",
    orderSlot: 3,
    reviewerName: "Dimas Pratama",
    reviewerCity: "Surabaya",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Pesan 4 bungkus sekaligus dapat diskon grosir 8%. Rasa robusta dataran tinggi Pupuan memang lebih bersih dan manis.",
    daysAgo: 12,
  },

  // 5. Salak Gula Pasir Bali (1 Kg)
  {
    productSlug: "salak-gula-pasir-bali-pupuan",
    sampleProductId: "sample-prod-5",
    orderSlot: 1,
    reviewerName: "Melati Wulandari",
    reviewerCity: "Jakarta Timur",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Ukurannya memang mungil khas salak Bali, tapi renyah dan manisnya bersih tanpa rasa sepat di ujung. Anak-anak di rumah suka banget.",
    daysAgo: 4,
  },
  {
    productSlug: "salak-gula-pasir-bali-pupuan",
    sampleProductId: "sample-prod-5",
    orderSlot: 3,
    reviewerName: "Wahyu Setiawan",
    reviewerCity: "Semarang",
    courierLabel: "PAXEL (Next-Day)",
    rating: 4,
    comment:
      "Packing kardusnya kuat, salak tidak tergencet selama kirim ke Semarang. Manis segar sampai kulit arinya renyah.",
    daysAgo: 10,
  },

  // 6. Paket Sayur Organik Pupuan (1 Kg)
  {
    productSlug: "paket-sayur-organik-dataran-tinggi-pupuan",
    sampleProductId: "sample-prod-6",
    orderSlot: 2,
    reviewerName: "Ayu Saraswati",
    reviewerCity: "Denpasar Selatan",
    courierLabel: "GOSEND (Instant)",
    rating: 5,
    comment:
      "Sayuran daunnya segar banget seperti baru petik subuh. Pakcoy dan buncisnya renyah, wortelnya juga manis alami.",
    daysAgo: 2,
  },
  {
    productSlug: "paket-sayur-organik-dataran-tinggi-pupuan",
    sampleProductId: "sample-prod-6",
    orderSlot: 3,
    reviewerName: "Clara Santoso",
    reviewerCity: "Seminyak, Badung",
    courierLabel: "GRAB (Same-Day)",
    rating: 5,
    comment:
      "Sudah dikemas pakai thermal bag dingin jadi daun tidak layu di jalan. Pas banget buat stok masak 4–5 hari.",
    daysAgo: 6,
  },

  // 7. Biji Kakao Fermentasi Pupuan (500 g)
  {
    productSlug: "biji-kakao-fermentasi-pupuan-500g",
    sampleProductId: "sample-prod-7",
    orderSlot: 1,
    reviewerName: "Reza Mahendra",
    reviewerCity: "Bogor",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Fermentasinya matang merata (dibelah warnanya cokelat penuh, bukan ungu). Pas disangrai aroma fruity dan cokelatnya keluar bersih.",
    daysAgo: 5,
  },
  {
    productSlug: "biji-kakao-fermentasi-pupuan-500g",
    sampleProductId: "sample-prod-7",
    orderSlot: 3,
    reviewerName: "Tara Artisan",
    reviewerCity: "Bandung",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Kadar air kering pas, biji bersih dari kerikil atau jamur. Sangat layak untuk bahan eksperimen cokelat bean-to-bar.",
    daysAgo: 13,
  },

  // 8. Bunga Cengkeh Kering Pupuan (250 g)
  {
    productSlug: "bunga-cengkeh-kering-pupuan-250g",
    sampleProductId: "sample-prod-8",
    orderSlot: 1,
    reviewerName: "Ibu Hartini",
    reviewerCity: "Surabaya",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Wangi cengkehnya tajam dan bersih tanpa tangkai atau pasir. Pakai sedikit saja untuk gulai atau wedang sudah harum sekali.",
    daysAgo: 4,
  },
  {
    productSlug: "bunga-cengkeh-kering-pupuan-250g",
    sampleProductId: "sample-prod-8",
    orderSlot: 3,
    reviewerName: "Arif Rahman",
    reviewerCity: "Solo",
    courierLabel: "PAXEL (Next-Day)",
    rating: 4,
    comment:
      "Kemasan tertutup rapat, kuntum cengkehnya utuh-utuh dan kering bagus.",
    daysAgo: 14,
  },

  // 9. Jahe Merah Segar Pupuan (500 g)
  {
    productSlug: "jahe-merah-segar-pupuan-500g",
    sampleProductId: "sample-prod-9",
    orderSlot: 2,
    reviewerName: "Komang Adi",
    reviewerCity: "Denpasar",
    courierLabel: "GOSEND (Instant)",
    rating: 5,
    comment:
      "Jahe merahnya tua dan pedas hangat pas diseduh. Kulitnya juga bersih sudah dicuci rapi dari kebun.",
    daysAgo: 3,
  },
  {
    productSlug: "jahe-merah-segar-pupuan-500g",
    sampleProductId: "sample-prod-9",
    orderSlot: 1,
    reviewerName: "Dian Purnama",
    reviewerCity: "Jakarta Pusat",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Rimpangnya keras padat tidak keriput, minyak atsirinya terasa kuat waktu digeprek untuk wedang jahe.",
    daysAgo: 9,
  },

  // 10. Kunyit Organik Segar Pupuan (500 g)
  {
    productSlug: "kunyit-organik-segar-pupuan-500g",
    sampleProductId: "sample-prod-10",
    orderSlot: 2,
    reviewerName: "Putu Mirah",
    reviewerCity: "Sanur, Denpasar",
    courierLabel: "GRAB (Instant)",
    rating: 5,
    comment:
      "Warna daging kunyitnya jingga tua pekat, bikin jamu kunyit asam dan base genep jadi wangi dan warnanya cantik.",
    daysAgo: 2,
  },
  {
    productSlug: "kunyit-organik-segar-pupuan-500g",
    sampleProductId: "sample-prod-10",
    orderSlot: 1,
    reviewerName: "Siti Rahmawati",
    reviewerCity: "Depok",
    courierLabel: "PAXEL (Next-Day)",
    rating: 5,
    comment:
      "Kunyit masih segar utuh saat tiba di Depok, tidak ada yang busuk atau lembek.",
    daysAgo: 8,
  },
];

export function getFallbackProductReviews(
  productId: string,
  productSlug?: string,
): ProductReview[] {
  const nowMs = Date.now();
  return SAMPLE_REVIEW_ITEMS.filter(
    (r) =>
      r.sampleProductId === productId ||
      (productSlug && r.productSlug === productSlug),
  ).map((r, idx) => ({
    id: `sample-rev-${r.sampleProductId}-${idx + 1}`,
    productId,
    orderId: `sample-order-${r.orderSlot}`,
    orderNumber: `TF-SEED-REV-0${r.orderSlot}`,
    reviewerName: r.reviewerName,
    reviewerCity: r.reviewerCity,
    courierLabel: r.courierLabel,
    rating: r.rating,
    comment: r.comment,
    isPublished: true,
    createdAt: new Date(nowMs - r.daysAgo * 86400_000),
  }));
}
