import Link from "next/link";
import type { PublicProductItem } from "@/lib/catalog";
import { formatRupiah, formatWeight } from "@/lib/utils";

export function ProductCard({ item }: { item: PublicProductItem }) {
  const { product, images, variants } = item;
  const coverUrl = images[0]?.url ?? "/images/manggis-pupuan.jpg";
  const minPrice =
    variants.length > 0
      ? Math.min(...variants.map((v) => v.priceIdr))
      : product.basePriceIdr;

  return (
    <Link
      href={`/produk/${product.slug}`}
      className="group rounded-xl sm:rounded-2xl border border-[#cfe0d2] bg-white overflow-hidden flex flex-col justify-between hover:border-[#286044] hover:shadow-sm transition"
    >
      <div>
        <div className="relative aspect-[4/3] bg-[#e2efe4] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverUrl}
            alt={product.name}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-300"
          />
          {product.stock <= 0 && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              <span className="px-3 py-1 rounded-full bg-white text-xs font-semibold text-[#163d28]">
                Stok Habis
              </span>
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] sm:text-[11px] text-[#4b6b56]">
            <span>{product.category}</span>
            <span
              className={
                product.storageType === "frozen"
                  ? "inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700"
                  : "inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
              }
            >
              {product.storageType === "frozen" ? "Frozen" : "Fresh"}
            </span>
          </div>
          <h3 className="font-semibold text-xs sm:text-sm text-[#163d28] group-hover:text-[#c86d2d] line-clamp-2 leading-snug">
            {product.name}
          </h3>
        </div>
      </div>

      <div className="px-3 pb-3 sm:px-4 sm:pb-4 pt-1 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
        <span className="text-sm sm:text-base font-bold text-[#163d28]">
          {variants.length > 1 ? "Mulai " : ""}
          {formatRupiah(minPrice)}
        </span>
        <span className="text-[10px] sm:text-[11px] text-[#4b6b56]">
          {formatWeight(product.weightGrams)} · Stok {product.stock}
        </span>
      </div>
    </Link>
  );
}
