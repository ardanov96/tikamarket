export interface ParsedRestockContact {
  valid: boolean;
  channel: "whatsapp" | "email";
  normalizedContact: string;
  error?: string;
}

export function parseRestockContact(raw: string): ParsedRestockContact {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      channel: "whatsapp",
      normalizedContact: "",
      error: "Masukkan nomor WhatsApp atau alamat email.",
    };
  }

  if (trimmed.includes("@")) {
    const email = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        valid: false,
        channel: "email",
        normalizedContact: email,
        error: "Format alamat email tidak valid.",
      };
    }
    return { valid: true, channel: "email", normalizedContact: email };
  }

  const digits = trimmed.replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;

  if (normalized.length < 10 || normalized.length > 15) {
    return {
      valid: false,
      channel: "whatsapp",
      normalizedContact: normalized,
      error: "Nomor WhatsApp tidak valid (minimal 9 digit angka).",
    };
  }

  return { valid: true, channel: "whatsapp", normalizedContact: normalized };
}
