import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tika Farms — Hasil Perkebunan Segar Pupuan, Bali",
    short_name: "Tika Farms",
    description:
      "Belanja buah segar, durian Kane, manggis organik, sayur dataran tinggi, rempah, kakao, dan kopi robusta langsung dari kebun Pupuan, Tabanan, Bali.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f8f4",
    theme_color: "#163d28",
    lang: "id",
    icons: [
      {
        src: "/icon.png",
        sizes: "256x256",
        type: "image/png",
      },
    ],
  };
}
