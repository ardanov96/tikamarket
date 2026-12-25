"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintActionButton({
  label = "Cetak / Simpan PDF",
}: {
  label?: string;
}) {
  return (
    <Button type="button" variant="harvest" onClick={() => window.print()}>
      <Printer className="w-4 h-4" />
      {label}
    </Button>
  );
}
