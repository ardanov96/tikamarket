import { cn } from "@/lib/utils";

/**
 * Logo resmi Tika Farms dengan crop melingkar agar emblem tampil penuh dan tajam.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f4f8f4]",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/logo.jpeg"
        alt="Logo Tika Farms"
        className="h-full w-full object-cover scale-[1.82]"
      />
    </span>
  );
}
