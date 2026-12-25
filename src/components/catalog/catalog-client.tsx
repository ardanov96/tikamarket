"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import type { PublicProductItem } from "@/lib/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import { Input, SelectInput } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

export function CatalogClient({
  items,
  initialQuery = "",
  initialCategory = "all",
}: {
  items: PublicProductItem[];
  initialQuery?: string;
  initialCategory?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [storage, setStorage] = useState("all");
  const [sort, setSort] = useState<"latest" | "price_asc" | "price_desc">("latest");

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.product.category));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      const p = item.product;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchCat = category === "all" || p.category === category;
      const matchStorage = storage === "all" || p.storageType === storage;
      return matchQ && matchCat && matchStorage;
    });

    if (sort === "price_asc") {
      return [...list].sort(
        (a, b) => a.product.basePriceIdr - b.product.basePriceIdr,
      );
    }
    if (sort === "price_desc") {
      return [...list].sort(
        (a, b) => b.product.basePriceIdr - a.product.basePriceIdr,
      );
    }
    return list;
  }, [items, query, category, storage, sort]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {/* Filter Kategori Pill */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
              category === "all"
                ? "text-white"
                : "border border-[#c5d9c9] bg-white text-[#344d3c] hover:border-[#286044]",
            )}
          >
            {category === "all" && (
              <motion.span
                layoutId="catalog-category-pill"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#163d28]"
              />
            )}
            <span className="relative z-10">Semua ({items.length})</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
                category === cat
                  ? "text-white"
                  : "border border-[#c5d9c9] bg-white text-[#344d3c] hover:border-[#286044]",
              )}
            >
              {category === cat && (
                <motion.span
                  layoutId="catalog-category-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#163d28]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          ))}
        </div>

        {/* Pencarian & Urutan */}
        <div className="grid sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-6">
            <Search className="w-4 h-4 text-[#7b8b80] absolute left-3 top-3 sm:top-2.5" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari manggis, durian, kopi, rempah..."
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-3">
            <SelectInput
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
            >
              <option value="all">Semua Kondisi Simpan</option>
              <option value="chiller">Dingin (Chiller)</option>
              <option value="frozen">Beku (Frozen)</option>
              <option value="ambient">Suhu Ruang</option>
            </SelectInput>
          </div>
          <div className="sm:col-span-3">
            <SelectInput
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "latest" | "price_asc" | "price_desc")
              }
            >
              <option value="latest">Panen Terbaru</option>
              <option value="price_asc">Harga Termurah</option>
              <option value="price_desc">Harga Termahal</option>
            </SelectInput>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#bfd4c3] bg-white p-12 text-center text-sm text-[#3f5f4b]">
          Tidak ada produk yang cocok dengan filter Anda.
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {filtered.map((item) => (
            <ProductCard key={item.product.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
