import type {
  CmsArticle,
  CmsBanner,
  CmsPage,
  Product,
  ProductImage,
  ProductVariant,
} from "@/db/schema";

export interface PublicProductItem {
  product: Product;
  images: ProductImage[];
  variants: ProductVariant[];
  earliestExpiry: Date | null;
  latestHarvest: Date | null;
}

const now = new Date();
const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400_000);
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400_000);

export const SAMPLE_BANNERS: CmsBanner[] = [
  {
    id: "sample-banner-1",
    title: "Panen Segar Dataran Tinggi Pupuan, Bali",
    subtitle:
      "Buah, sayur organik, rempah, dan kopi pilihan petani Pupuan. Dikirim cepat via GoSend/Grab area Bali serta Paxel berpendingin ke luar kota.",
    imageUrl: "/images/hero-pupuan.jpg",
    ctaLabel: "Belanja Panen",
    ctaHref: "/produk",
    position: "hero",
    isActive: true,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  },
];

export const SAMPLE_PAGES: CmsPage[] = [
  {
    id: "sample-page-1",
    slug: "tentang-pupuan",
    title: "Tentang Kebun Pupuan, Bali",
    metaDescription:
      "Mengenal sentra perkebunan dataran tinggi Pupuan di Tabanan, Bali: profil elevasi 500–900 mdpl, komoditas manggis, durian Kane, alpukat mentega, dan kopi robusta.",
    content:
      "Kecamatan Pupuan di Kabupaten Tabanan, Bali berada pada ketinggian 500–900 mdpl dengan curah hujan seimbang, udara pegunungan sejuk, dan tanah andosol vulkanik subur.\n\nTika Farms bermitra langsung dengan petani lokal Pupuan untuk memanen manggis organik, durian Kane kupas beku, alpukat mentega, salak gula pasir Bali, sayur dataran tinggi, kopi robusta, biji kakao fermentasi, dan rempah sesuai jadwal pesanan.",
    isPublished: true,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "sample-page-2",
    slug: "pengiriman-dingin",
    title: "Panduan Pengiriman (Instant Bali & Paxel)",
    metaDescription:
      "Aturan jam cutoff pengiriman 12:00 WITA, kemasan thermal bag + ice gel, cakupan GoSend/Grab area Bali, Paxel Cold-Chain nasional, dan garansi kesegaran 6 jam.",
    content:
      "## 1. Pengiriman Area Bali (GoSend & GrabExpress Instant)\n\nPesanan untuk wilayah Denpasar, Badung, Canggu, Seminyak, Sanur, Gianyar, Ubud, Tabanan, dan Jimbaran dilayani kurir instan menggunakan pin titik peta saat checkout.\n\n- Order terkonfirmasi sebelum pukul **12:00 WITA** (Senin–Sabtu) dipanen dan dikirim di hari yang sama.\n- Order setelah pukul **12:00 WITA** masuk antrean panen pagi berikutnya agar buah dan sayur tetap segar.\n\n## 2. Pengiriman Luar Kota / Nasional (Paxel Cold-Chain)\n\nUntuk kota besar di Jawa, Sumatera, Kalimantan, Sulawesi, dan Bali luar zona instan, kami menggunakan **Paxel Same-Day, Next-Day, dan Paxel Frozen**.\n\n- Produk berstatus Chiller dan Frozen otomatis dikemas dengan **thermal bag + ice gel** food-grade.\n- Tambahan berat kemasan dingin dihitung otomatis di keranjang agar ongkos kirim tetap akurat.\n- Lihat pilihan [Katalog Panen Pupuan](/produk) untuk mengecek label **Fresh** atau **Frozen** tiap produk.\n\n## 3. Garansi Kesegaran 6 Jam\n\nJika produk segar atau beku tiba dalam kondisi rusak atau tidak dingin, hubungi tim kami melalui tombol WhatsApp maksimal **6 jam setelah paket diterima** dengan melampirkan foto atau video unboxing.",
    isPublished: true,
    createdAt: now,
    updatedAt: now,
  },
];

export const SAMPLE_ARTICLES: CmsArticle[] = [
  {
    id: "sample-art-1",
    slug: "pengiriman-dingin-untuk-buah-segar-pupuan",
    title: "Bagaimana Pengiriman Dingin Menjaga Rasa Buah Pupuan Sampai Luar Kota",
    excerpt:
      "Suhu selama perjalanan sangat memengaruhi tekstur dan kemanisan buah tropis Bali. Simak alur pra-pendinginan, thermal bag, dan Paxel berpendingin.",
    content:
      "Banyak pembeli di luar Bali ragu memesan buah segar karena takut rusak atau terlanjur matang di perjalanan. Padahal, kunci kesegaran hasil kebun terletak pada pengendalian suhu sejak buah baru turun dari pohon hingga masuk ke tangan penerima.\n\n## Mengapa Suhu Panas Merusak Buah Tropis?\n\nSetelah dipetik, buah segar seperti manggis dan daging durian kupas tetap melakukan respirasi alami. Pada suhu ruang tropis di atas 30°C, laju respirasi meningkat cepat sehingga kulit mengeras, daging berair, dan rasa manis berubah asam.\n\n## 3 Tahap Pengemasan Dingin Tika Farms\n\n- **Panen pagi sesuai batch:** Produk baru dipetik atau dikeluarkan dari chiller sesuai daftar pesanan harian sehingga tidak menumpuk di gudang.\n- **Pra-pendinginan (Pre-cooling):** Suhu buah diturunkan terlebih dahulu sebelum masuk ruang kemas agar tidak membawa panas kebun ke dalam paket.\n- **Thermal bag & ice gel:** Setiap item berstatus dingin atau beku dilapisi kantong insulasi serta ice gel yang disesuaikan dengan durasi estimasi Paxel Same-Day atau Next-Day.\n\n## Produk Apa Saja yang Memakai Kemasan Dingin?\n\nLayanan berpendingin diterapkan pada [Manggis Organik Pupuan Grade A](/produk/manggis-organik-pupuan-grade-a), [Durian Kane Pupuan Kupas Beku](/produk/durian-kane-pupuan-kupas-beku), dan [Paket Sayur Organik Pupuan](/produk/paket-sayur-organik-dataran-tinggi-pupuan). Anda juga bisa membaca aturan lengkap jam kirim di halaman [Panduan Pengiriman](/info/pengiriman-dingin).",
    coverImageUrl: "/images/manggis-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(1),
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
  },
  {
    id: "sample-art-2",
    slug: "mengenal-musim-panen-manggis-dan-durian-pupuan",
    title: "Kalender Musim Panen Manggis dan Durian Kane Pupuan, Tabanan",
    excerpt:
      "Perbedaan elevasi 500–900 mdpl di dataran tinggi Pupuan membuat puncak panen manggis dan durian Kane berlangsung bertahap dengan rasa manis merata.",
    content:
      "Pupuan di Kabupaten Tabanan dikenal sebagai salah satu sentra buah dataran tinggi paling subur di Bali. Karena lereng kebun terbentang dari ketinggian 500 hingga 900 mdpl, waktu matang buah di zona bawah dan zona atas tidak terjadi bersamaan.\n\n## Kapan Puncak Panen Manggis & Durian Kane?\n\n- **Durian Kane Pupuan (November – Februari):** Dikenal dengan daging kuning tebal, tekstur creamy lembut, dan rasa manis pahit yang legit tanpa serat berlebihan.\n- **Manggis Organik Pupuan (Desember – Maret):** Kulit ungu tua mengilap, kelopak hijau segar, dan kadar getah minimal karena dipetik hati-hati.\n- **Salak Gula Pasir (Desember – April):** Puncak panen berlangsung hampir bersamaan pada awal tahun dengan rasa manis renyah.\n\n## Mengapa Petik Matang Pohon Penting?\n\nPetani mitra Tika Farms memetik buah saat mencapai kematangan fisiologis di pohon tanpa karbit. Khusus durian Kane, buah matang pohon segera dikupas higienis dan dibekukan cepat agar tersedia lebih lama di luar puncak musim. Cek ketersediaan stok panen minggu ini melalui [Durian Kane Pupuan Kupas Beku](/produk/durian-kane-pupuan-kupas-beku) atau lihat peta zona kebun di halaman [Kebun Pupuan](/info/tentang-pupuan).",
    coverImageUrl: "/images/durian-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(3),
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
  {
    id: "sample-art-3",
    slug: "tips-mematangkan-alpukat-mentega-di-rumah",
    title: "Cara Mematangkan Alpukat Mentega Agar Pulen Merata Tanpa Busuk",
    excerpt:
      "Panduan hari ke-1 sampai ke-3 mematangkan alpukat mentega Pupuan di suhu ruang sebelum masuk kulkas agar teksturnya lembut sempurna.",
    content:
      "Alpukat mentega yang dikirim langsung dari kebun biasanya sengaja dipetik saat sudah tua pohon namun masih bertekstur keras. Tujuannya agar buah aman dari memar selama perjalanan kurir maupun Paxel.\n\n## Langkah Mematangkan di Suhu Ruang\n\n1. **Keluarkan dari kardus pengiriman:** Letakkan buah di keranjang terbuka atau di atas meja dengan sirkulasi udara baik, jauh dari sinar matahari langsung.\n2. **Jangan bungkus plastik rapat:** Plastik tertutup menahan kelembapan sehingga memicu bercak hitam pada kulit sebelum daging buah matang.\n3. **Percepat dengan buah penghasil etilen:** Jika ingin lebih cepat empuk (1–2 hari), taruh alpukat di dalam kantong kertas bersama satu buah pisang matang.\n\n## Tanda Siap Disantap & Cara Simpan di Kulkas\n\nTekan perlahan bagian pangkal dekat tangkai buah. Jika terasa sedikit lentur—tidak keras seperti batu namun belum terlalu lembek—alpukat sudah pulen merata. Bila belum langsung dimakan, barulah pindahkan ke chiller kulkas agar awet 3–4 hari ke depan. Pesan stok segar mingguan di [Alpukat Mentega Pupuan Segar](/produk/alpukat-mentega-pupuan-segar).",
    coverImageUrl: "/images/alpukat-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(5),
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
  {
    id: "sample-art-4",
    slug: "karakter-kopi-robusta-dataran-tinggi-pupuan",
    title: "Karakter Rasa Kopi Robusta Dataran Tinggi Pupuan, Bali",
    excerpt:
      "Ditanam di ketinggian 700 mdpl di bawah pohon penaung, kopi robusta Pupuan memiliki body tebal dengan catatan rasa cokelat gelap dan karamel.",
    content:
      "Selama ini kopi robusta sering dianggap hanya punya rasa pahit menyengat. Kopi robusta dari Kecamatan Pupuan mematahkan anggapan tersebut karena kondisi mikroklimat pegunungan Tabanan memberi waktu pematangan ceri kopi lebih lambat.\n\n## Profil Cita Rasa Robusta Pupuan\n\n- **Elevasi 650–800 mdpl:** Udara sejuk memperlambat pembentukan gula pada buah ceri kopi.\n- **Petik merah selektif:** Petani memisahkan buah merah matang dari buah hijau untuk mengurangi rasa sepat.\n- **Tasting notes khas:** Body penuh, keasaman rendah, dengan sentuhan cokelat gelap, kacang panggang, dan manis karamel di akhir tegukan.\n\n## Saran Seduh Harian di Rumah\n\nUntuk kopi susu kekinian maupun tubruk klasik, gunakan rasio 1:15 (15 gram bubuk kopi untuk 225 ml air bersuhu 90–93°C). Anda dapat memilih varian biji utuh maupun giling halus sesuai alat seduh pada produk [Kopi Robusta Pupuan Fresh Roast](/produk/kopi-robusta-pupuan-fresh-roast-250g).",
    coverImageUrl: "/images/kopi-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(7),
    createdAt: daysAgo(7),
    updatedAt: daysAgo(7),
  },
  {
    id: "sample-art-5",
    slug: "fermentasi-biji-kakao-pupuan-untuk-cokelat-artisan",
    title: "Mengapa Fermentasi 5 Hari Menentukan Mutu Biji Kakao Pupuan",
    excerpt:
      "Proses fermentasi kotak kayu memunculkan prekursor aroma cokelat dan buah kering sebelum biji kakao Pupuan dijemur dan disangrai.",
    content:
      "Kualitas cokelat batangan artisan maupun bubuk minuman kakao tidak hanya ditentukan saat proses sangrai, melainkan dimulai dari kebun tepat setelah buah kakao dibelah.\n\n## Peran Fermentasi 5 Hari pada Biji Kakao\n\nBiji kakao yang langsung dicuci dan dijemur tanpa fermentasi umumnya berwarna ungu pekat di bagian dalam dan menghasilkan rasa sepat serta pahit datar. Sebaliknya, petani mitra Pupuan melakukan fermentasi kotak kayu selama 5 hari penuh dengan pembalikan berkala setiap 48 jam.\n\n- **Hari ke-1 s/d ke-2:** Lapisan pulp manis di sekitar biji mengalami proses ragi alami dan menghasilkan panas.\n- **Hari ke-3 s/d ke-5:** Reaksi enzimatik mengubah warna dalam biji menjadi cokelat merata serta membentuk calon aroma buah dan karamel.\n- **Penjemuran para-para:** Biji dikeringkan perlahan di bawah matahari hingga kadar air turun di bawah 7,5% agar tahan simpan hingga 6 bulan.\n\nProduk ini cocok bagi perajin cokelat *bean-to-bar* maupun olahan minuman rumahan. Lihat detail kemasan di [Biji Kakao Fermentasi Pupuan (500 g)](/produk/biji-kakao-fermentasi-pupuan-500g).",
    coverImageUrl: "/images/kakao-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(9),
    createdAt: daysAgo(9),
    updatedAt: daysAgo(9),
  },
  {
    id: "sample-art-6",
    slug: "cara-menyimpan-sayur-organik-agar-tahan-seminggu",
    title: "Cara Menyimpan Sayur Organik di Kulkas Agar Tetap Renyah",
    excerpt:
      "Teknik penyerapan uap air dan pemisahan sayur daun membantu hasil panen organik dataran tinggi bertahan segar hingga 5–7 hari.",
    content:
      "Sayuran organik dari dataran tinggi Pupuan dipanen pagi hari tanpa lapisan lilin atau bahan pengawet. Karena itu, perlakuan penyimpanan begitu tiba di dapur sangat menentukan kerenyahannya.\n\n## 4 Kebiasaan Agar Sayur Tidak Cepat Layu\n\n1. **Jangan dicuci sebelum disimpan:** Air yang tersisa di sela daun mempercepat pembusukan di suhu dingin. Cuci hanya bagian yang akan langsung dimasak.\n2. **Gunakan tisu dapur kering:** Lapisi bagian dalam wadah atau kantong penyimpanan dengan selembar tisu untuk menyerap embun berlebih.\n3. **Pisahkan dari buah penghasil gas etilen:** Jauhkan sayur hijau dari apel, pisang, atau alpukat matang karena gas etilen membuat daun cepat menguning.\n4. **Simpan di laci sayur (4–6°C):** Bagian paling bawah kulkas menjaga kelembapan tetap stabil tanpa membekukan daun.\n\nDapatkan sayuran panen pagi bebas pestisida sintetis dalam kemasan siap masak di [Paket Sayur Organik Pupuan (1 Kg)](/produk/paket-sayur-organik-dataran-tinggi-pupuan).",
    coverImageUrl: "/images/sayur-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(11),
    createdAt: daysAgo(11),
    updatedAt: daysAgo(11),
  },
  {
    id: "sample-art-7",
    slug: "memilih-jahe-merah-dan-kunyit-segar-untuk-jamu",
    title: "Membedakan Jahe Merah dan Kunyit Panen Tua untuk Jamu & Bumbu",
    excerpt:
      "Rimpang jahe merah usia 10–12 bulan dan kunyit organik Pupuan memiliki kadar minyak atsiri pekat, pedas hangat, dan warna jingga cerah.",
    content:
      "Untuk kebutuhan jamu harian seperti kunyit asam maupun wedang jahe, pemilihan umur panen rimpang jauh lebih menentukan khasiat dan aromanya dibanding sekadar ukuran besar.\n\n## Ciri Rimpang Panen Tua Berkualitas\n\n- **Jahe merah Pupuan:** Kulit luar kemerahan agak kusam, daging berserat rapat, serta mengeluarkan aroma pedas tajam saat dipatahkan. Umur panen 10–12 bulan membuat kadar gingerol lebih tinggi.\n- **Kunyit organik segar:** Kulit tipis mudah dibersihkan, bagian dalam berwarna jingga pekat merata tanpa bagian berair.\n\n## Tips Mengolah Agar Minyak Atsiri Tidak Menguap\n\nCuci bersih rimpang dengan sikat lembut, lalu cukup geprek atau iris tipis tanpa mengupas seluruh kulitnya terlalu dalam karena banyak minyak atsiri tersimpan tepat di bawah lapisan kulit. Seduh dengan air panas mendidih selama 10 menit dan tambahkan madu setelah hangat.\n\nStok rimpang segar tersedia sepanjang tahun di [Jahe Merah Segar Pupuan (500 g)](/produk/jahe-merah-segar-pupuan-500g) dan [Kunyit Organik Segar Pupuan (500 g)](/produk/kunyit-organik-segar-pupuan-500g).",
    coverImageUrl: "/images/jahe-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(13),
    createdAt: daysAgo(13),
    updatedAt: daysAgo(13),
  },
  {
    id: "sample-art-8",
    slug: "keunggulan-cengkeh-bali-dari-lereng-pupuan",
    title: "Aroma Khas Cengkeh Kering Lereng Pupuan dan Cara Menyimpannya",
    excerpt:
      "Dipetik tepat sebelum kelopak mekar dan dijemur di atas para-para bersih, cengkeh Pupuan kaya eugenol untuk bumbu masakan dan seduhan rempah.",
    content:
      "Selain kopi dan kakao, lereng perbukitan Pupuan di Tabanan juga dikenal menghasilkan cengkeh kering berkualitas tinggi. Kondisi iklim lembap dengan sinar matahari pagi cukup membuat kuntum bunga cengkeh berkembang padat.\n\n## Apa Penentu Mutu Cengkeh Kering?\n\n- **Waktu petik tepat:** Kuntum dipanen saat warna mulai semburat kemerahan sebelum kelopak mekar penuh, fase di mana minyak atsiri (eugenol) berada pada titik tertinggi.\n- **Pengeringan di para-para bersih:** Bunga cengkeh tidak dijemur langsung di tanah agar bebas debu, kerikil, dan jamur.\n- **Uji tekan sederhana:** Cengkeh yang kering baik bertekstur kokoh, berwarna cokelat kemerahan gelap, dan tetap meninggalkan sedikit jejak minyak harum saat ditekan dengan kuku.\n\n## Cara Simpan Agar Wanginya Bertahan Lama\n\nSimpan bunga cengkeh kering di dalam stoples kaca kedap udara di lemari bumbu yang sejuk dan gelap agar aromanya terjaga hingga 12 bulan. Pesan kemasan 250 gram di [Bunga Cengkeh Kering Pupuan](/produk/bunga-cengkeh-kering-pupuan-250g).",
    coverImageUrl: "/images/cengkeh-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(15),
    createdAt: daysAgo(15),
    updatedAt: daysAgo(15),
  },
  {
    id: "sample-art-9",
    slug: "beda-salak-gula-pasir-bali-dengan-salak-pondoh",
    title: "Beda Salak Gula Pasir Bali dengan Salak Pondoh: Ukuran, Tekstur & Rasa",
    excerpt:
      "Meski ukurannya lebih mungil, salak gula pasir khas Bali terkenal sangat manis tanpa rasa sepat, renyah, dan nikmat dimakan bersama selaput tipisnya.",
    content:
      "Banyak penikmat buah luar Bali kaget saat pertama kali melihat salak gula pasir Bali karena ukurannya jauh lebih kecil dibanding salak pondoh Jawa. Namun di balik ukurannya yang mungil, terdapat karakter rasa yang membuat salak Bali banyak diburu.\n\n## Perbandingan Salak Gula Pasir Bali vs Salak Pondoh\n\n- **Ukuran & bentuk:** Salak gula pasir berukuran kecil hingga sedang (sering berisi 1–2 siung daging), sedangkan salak pondoh berukuran lebih besar.\n- **Profil rasa:** Salak gula pasir terasa manis bersih dari gigitan pertama hingga bagian terdekat biji tanpa rasa sepat sedikit pun.\n- **Tekstur & selaput:** Daging buah renyah berair dengan kulit ari tipis yang ikut renyah dimakan.\n\n## Tips Memilih & Menyimpan Salak Bali\n\nPilih buah dengan sisik rapat berwarna cokelat kehitaman dan aroma segar. Di suhu ruang sejuk, salak bertahan 5–8 hari; masukkan ke laci buah kulkas jika ingin menyimpannya lebih lama. Cek stok panennya di [Salak Gula Pasir Bali (1 Kg)](/produk/salak-gula-pasir-bali-pupuan).",
    coverImageUrl: "/images/salak-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(17),
    createdAt: daysAgo(17),
    updatedAt: daysAgo(17),
  },
  {
    id: "sample-art-10",
    slug: "panduan-terima-paket-beku-dan-dingin-paxel",
    title: "Panduan Saat Paket Dingin atau Beku Paxel Tiba di Rumah",
    excerpt:
      "Checklist cepat membuka thermal bag durian kupas beku dan manggis dingin agar kualitas rasa terjaga serta syarat klaim garansi 6 jam.",
    content:
      "Pengiriman produk segar dan beku lintas kota membutuhkan penanganan cepat begitu kurir tiba di alamat tujuan. Ikuti langkah singkat ini agar buah dan sayur tetap dalam kondisi terbaik.\n\n## Langkah Segera Saat Paket Tiba\n\n1. **Rekam video unboxing singkat:** Dokumentasikan kondisi segel kardus, thermal bag, ice gel, dan fisik produk sebagai syarat klaim garansi kesegaran.\n2. **Pisahkan berdasarkan jenis simpan:** Item berlabel **Frozen** seperti [Durian Kane Pupuan Kupas Beku](/produk/durian-kane-pupuan-kupas-beku) langsung masukkan ke *freezer* jika belum langsung dinikmati. Item **Fresh Chiller** seperti [Manggis Organik Pupuan](/produk/manggis-organik-pupuan-grade-a) dan sayur organik pindahkan ke kulkas bagian bawah.\n3. **Gunakan kembali ice gel:** Ice gel food-grade di dalam paket dapat dibekukan ulang untuk keperluan tas pendingin pribadi Anda.\n\n## Prosedur Garansi Kesegaran 6 Jam\n\nApabila produk diterima rusak atau tidak dingin akibat kendala pengiriman, hubungi kami melalui tombol WhatsApp resmi atau cek status pesanan di halaman [Lacak Pesanan](/lacak) maksimal **6 jam setelah paket diterima**.",
    coverImageUrl: "/images/hero-pupuan.jpg",
    authorName: "Tim Tika Farms",
    isPublished: true,
    publishedAt: daysAgo(19),
    createdAt: daysAgo(19),
    updatedAt: daysAgo(19),
  },
];

function makeSimpleProduct(input: {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  storageType: "ambient" | "chiller" | "frozen";
  shelfLifeDays: number;
  requiresColdPackaging: boolean;
  packagingWeightGrams: number;
  basePriceIdr: number;
  costPriceIdr: number;
  weightGrams: number;
  stock: number;
  imageUrl: string;
  wholesaleTiers?: Array<{ minQty: number; discountPercent: number }>;
  variants?: ProductVariant[];
}): PublicProductItem {
  return {
    product: {
      id: input.id,
      sku: input.sku,
      slug: input.slug,
      name: input.name,
      description: input.description,
      category: input.category,
      origin: "Pupuan, Tabanan, Bali",
      storageType: input.storageType,
      shelfLifeDays: input.shelfLifeDays,
      requiresColdPackaging: input.requiresColdPackaging,
      packagingWeightGrams: input.packagingWeightGrams,
      allowedCourierSegments: ["local_instant", "domestic_perishable"],
      basePriceIdr: input.basePriceIdr,
      costPriceIdr: input.costPriceIdr,
      weightGrams: input.weightGrams,
      stock: input.stock,
      lowStockThreshold: 5,
      status: "active",
      metadata:
        input.wholesaleTiers && input.wholesaleTiers.length > 0
          ? { wholesaleTiers: input.wholesaleTiers }
          : null,
      createdAt: now,
      updatedAt: now,
    },
    images: [
      {
        id: `${input.id}-img`,
        productId: input.id,
        url: input.imageUrl,
        alt: input.name,
        position: 0,
        createdAt: now,
      },
    ],
    variants: input.variants ?? [],
    earliestExpiry: daysFromNow(input.shelfLifeDays),
    latestHarvest: now,
  };
}

export const SAMPLE_PRODUCTS: PublicProductItem[] = [
  makeSimpleProduct({
    id: "sample-prod-1",
    sku: "PUP-MANGGIS-1KG",
    slug: "manggis-organik-pupuan-grade-a",
    name: "Manggis Organik Pupuan Grade A",
    description:
      "Manggis organik Grade A dari kebun Pupuan, Tabanan (isi ±8–10 buah per kg). Kulit ungu mulus, daging putih tebal, rasa manis segar seimbang. Dikemas dengan perlindungan suhu untuk kirim Bali Instant maupun Paxel luar kota.",
    category: "Buah Segar",
    storageType: "chiller",
    shelfLifeDays: 6,
    requiresColdPackaging: true,
    packagingWeightGrams: 200,
    basePriceIdr: 55000,
    costPriceIdr: 32000,
    weightGrams: 1000,
    stock: 30,
    imageUrl: "/images/manggis-pupuan.jpg",
    wholesaleTiers: [
      { minQty: 3, discountPercent: 5 },
      { minQty: 5, discountPercent: 10 },
    ],
    variants: [
      {
        id: "sample-var-1a",
        productId: "sample-prod-1",
        sku: "PUP-MANGGIS-1KG",
        name: "Keranjang 1 Kg",
        priceIdr: 55000,
        weightGrams: 1000,
        stock: 20,
        options: { Kemasan: "1 Kg" },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample-var-1b",
        productId: "sample-prod-1",
        sku: "PUP-MANGGIS-2KG",
        name: "Keranjang Keluarga 2 Kg",
        priceIdr: 104000,
        weightGrams: 2000,
        stock: 10,
        options: { Kemasan: "2 Kg" },
        createdAt: now,
        updatedAt: now,
      },
    ],
  }),
  makeSimpleProduct({
    id: "sample-prod-2",
    sku: "PUP-DURIAN-500G",
    slug: "durian-kane-pupuan-kupas-beku",
    name: "Durian Kane Pupuan Kupas Beku",
    description:
      "Daging durian Kane kupas matang pohon dari kebun Pupuan, Tabanan (kemasan boks 500 g). Tekstur creamy lembut dengan manis pahit khas durian Bali, dikemas higienis beku dan dikirim bersama thermal bag + ice gel.",
    category: "Buah Segar",
    storageType: "frozen",
    shelfLifeDays: 14,
    requiresColdPackaging: true,
    packagingWeightGrams: 250,
    basePriceIdr: 95000,
    costPriceIdr: 60000,
    weightGrams: 500,
    stock: 20,
    imageUrl: "/images/durian-pupuan.jpg",
  }),
  makeSimpleProduct({
    id: "sample-prod-3",
    sku: "PUP-ALPUKAT-1KG",
    slug: "alpukat-mentega-pupuan-segar",
    name: "Alpukat Mentega Pupuan Segar",
    description:
      "Alpukat mentega tua pohon dari dataran tinggi Pupuan (isi ±3–4 buah per kg). Daging kuning pekat, pulen gurih tanpa serat. Dikirim dalam kondisi tua-mengkal agar aman di perjalanan dan matang merata 2–3 hari di suhu ruang.",
    category: "Buah Segar",
    storageType: "ambient",
    shelfLifeDays: 7,
    requiresColdPackaging: false,
    packagingWeightGrams: 150,
    basePriceIdr: 42000,
    costPriceIdr: 24000,
    weightGrams: 1000,
    stock: 40,
    imageUrl: "/images/alpukat-pupuan.jpg",
    wholesaleTiers: [
      { minQty: 3, discountPercent: 5 },
      { minQty: 6, discountPercent: 10 },
    ],
  }),
  makeSimpleProduct({
    id: "sample-prod-4",
    sku: "PUP-ROBUSTA-250G",
    slug: "kopi-robusta-pupuan-fresh-roast-250g",
    name: "Kopi Robusta Pupuan Fresh Roast",
    description:
      "Kopi Robusta Pupuan sangrai mingguan dari ketinggian 700 mdpl (petik merah selektif). Menghadirkan body tebal dengan catatan rasa cokelat gelap, kacang panggang, dan karamel. Cocok untuk tubruk, espresso, maupun es kopi susu.",
    category: "Kopi & Kakao",
    storageType: "ambient",
    shelfLifeDays: 180,
    requiresColdPackaging: false,
    packagingWeightGrams: 80,
    basePriceIdr: 68000,
    costPriceIdr: 38000,
    weightGrams: 250,
    stock: 50,
    imageUrl: "/images/kopi-pupuan.jpg",
    wholesaleTiers: [
      { minQty: 4, discountPercent: 8 },
      { minQty: 10, discountPercent: 15 },
    ],
    variants: [
      {
        id: "sample-var-4a",
        productId: "sample-prod-4",
        sku: "PUP-ROBUSTA-250G-B",
        name: "250 g (Biji Utuh)",
        priceIdr: 68000,
        weightGrams: 250,
        stock: 30,
        options: { Gilingan: "Whole Bean" },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "sample-var-4b",
        productId: "sample-prod-4",
        sku: "PUP-ROBUSTA-250G-G",
        name: "250 g (Giling Halus)",
        priceIdr: 68000,
        weightGrams: 250,
        stock: 20,
        options: { Gilingan: "Halus" },
        createdAt: now,
        updatedAt: now,
      },
    ],
  }),
  makeSimpleProduct({
    id: "sample-prod-5",
    sku: "PUP-SALAK-1KG",
    slug: "salak-gula-pasir-bali-pupuan",
    name: "Salak Gula Pasir Bali (1 Kg)",
    description:
      "Salak gula pasir khas dataran tinggi Bali (1 Kg). Ukuran buah mungil berkulit rapat dengan daging renyah, berair, dan rasa manis bersih tanpa sepat hingga ke biji.",
    category: "Buah Segar",
    storageType: "ambient",
    shelfLifeDays: 8,
    requiresColdPackaging: false,
    packagingWeightGrams: 150,
    basePriceIdr: 48000,
    costPriceIdr: 27000,
    weightGrams: 1000,
    stock: 35,
    imageUrl: "/images/salak-pupuan.jpg",
  }),
  makeSimpleProduct({
    id: "sample-prod-6",
    sku: "PUP-SAYUR-1KG",
    slug: "paket-sayur-organik-dataran-tinggi-pupuan",
    name: "Paket Sayur Organik Pupuan (1 Kg)",
    description:
      "Paket sayur organik panen pagi dari lereng atas Pupuan (total 1 Kg berisi buncis, pakcoy, wortel, dan daun bawang) tanpa pestisida sintetis. Dikirim dengan perlindungan suhu dingin agar tetap renyah setiba di dapur.",
    category: "Sayur Organik",
    storageType: "chiller",
    shelfLifeDays: 4,
    requiresColdPackaging: true,
    packagingWeightGrams: 200,
    basePriceIdr: 39000,
    costPriceIdr: 21000,
    weightGrams: 1000,
    stock: 25,
    imageUrl: "/images/sayur-pupuan.jpg",
  }),
  makeSimpleProduct({
    id: "sample-prod-7",
    sku: "PUP-KAKAO-500G",
    slug: "biji-kakao-fermentasi-pupuan-500g",
    name: "Biji Kakao Fermentasi Pupuan (500 g)",
    description:
      "Biji kakao kering Pupuan hasil fermentasi kotak kayu penuh selama 5 hari dan penjemuran para-para (500 g). Aroma buah dan cokelat bersih, siap disangrai untuk cokelat artisan bean-to-bar maupun minuman kakao.",
    category: "Kopi & Kakao",
    storageType: "ambient",
    shelfLifeDays: 180,
    requiresColdPackaging: false,
    packagingWeightGrams: 100,
    basePriceIdr: 75000,
    costPriceIdr: 45000,
    weightGrams: 500,
    stock: 28,
    imageUrl: "/images/kakao-pupuan.jpg",
    wholesaleTiers: [
      { minQty: 4, discountPercent: 8 },
      { minQty: 10, discountPercent: 15 },
    ],
  }),
  makeSimpleProduct({
    id: "sample-prod-8",
    sku: "PUP-CENGKEH-250G",
    slug: "bunga-cengkeh-kering-pupuan-250g",
    name: "Bunga Cengkeh Kering Pupuan (250 g)",
    description:
      "Bunga cengkeh kering pilihan dari lereng Pupuan, Tabanan (250 g). Dipetik sebelum mekar dan dijemur bersih di atas para-para sehingga kandungan minyak atsiri (eugenol) tetap pekat dan harum.",
    category: "Rempah & Bumbu",
    storageType: "ambient",
    shelfLifeDays: 365,
    requiresColdPackaging: false,
    packagingWeightGrams: 80,
    basePriceIdr: 62000,
    costPriceIdr: 36000,
    weightGrams: 250,
    stock: 45,
    imageUrl: "/images/cengkeh-pupuan.jpg",
  }),
  makeSimpleProduct({
    id: "sample-prod-9",
    sku: "PUP-JAHE-500G",
    slug: "jahe-merah-segar-pupuan-500g",
    name: "Jahe Merah Segar Pupuan (500 g)",
    description:
      "Rimpang jahe merah panen tua usia 10–12 bulan dari lahan subur Pupuan (500 g). Rasa pedas hangat dan kaya minyak atsiri, cocok untuk wedang jahe, jamu harian, dan bumbu masakan.",
    category: "Rempah & Bumbu",
    storageType: "ambient",
    shelfLifeDays: 14,
    requiresColdPackaging: false,
    packagingWeightGrams: 100,
    basePriceIdr: 32000,
    costPriceIdr: 18000,
    weightGrams: 500,
    stock: 36,
    imageUrl: "/images/jahe-pupuan.jpg",
  }),
  makeSimpleProduct({
    id: "sample-prod-10",
    sku: "PUP-KUNYIT-500G",
    slug: "kunyit-organik-segar-pupuan-500g",
    name: "Kunyit Organik Segar Pupuan (500 g)",
    description:
      "Kunyit organik segar berdaging jingga pekat dari kebun Pupuan, Bali (500 g). Kaya aroma rempah alami untuk jamu kunyit asam, loloh Bali, maupun bumbu kuning masakan rumah.",
    category: "Rempah & Bumbu",
    storageType: "ambient",
    shelfLifeDays: 14,
    requiresColdPackaging: false,
    packagingWeightGrams: 100,
    basePriceIdr: 24000,
    costPriceIdr: 13000,
    weightGrams: 500,
    stock: 42,
    imageUrl: "/images/kunyit-pupuan.jpg",
  }),
];
