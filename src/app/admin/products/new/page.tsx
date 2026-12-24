import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#3f5f4b] hover:text-[#163d28]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali
        </Link>
        <h1 className="text-2xl font-bold">Tambah Produk Baru</h1>
      </div>
      <ProductForm />
    </div>
  );
}
