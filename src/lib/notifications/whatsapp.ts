/**
 * Pengirim notifikasi WhatsApp Business Cloud API (opsional).
 * Jika WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID kosong, hanya mencatat log non-blocking.
 */
export async function sendWhatsAppOrderUpdate(input: {
  phone: string;
  orderNumber: string;
  customerName: string;
  statusLabel: string;
  trackingNumber?: string | null;
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!token || !phoneNumberId) {
    return {
      sent: false,
      reason: "WHATSAPP_ACCESS_TOKEN belum dikonfigurasi",
    };
  }

  const normalizedPhone = input.phone
    .replace(/\D/g, "")
    .replace(/^0/, "62");

  const textBody = [
    `Halo ${input.customerName},`,
    `Pesanan Tika Farms #${input.orderNumber} kini berstatus: *${input.statusLabel}*.`,
    input.trackingNumber ? `Nomor Resi: ${input.trackingNumber}` : null,
    `Terima kasih telah berbelanja hasil perkebunan segar Pupuan, Bali.`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: normalizedPhone,
        type: "text",
        text: { body: textBody },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    return { sent: false, reason: errText };
  }

  return { sent: true };
}
