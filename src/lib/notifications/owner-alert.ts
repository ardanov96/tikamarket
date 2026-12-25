import { sendTransactionalEmail } from "@/lib/notifications/email";

/**
 * Mengirim notifikasi cepat ke owner/admin (Telegram Bot &/atau Email Owner)
 * saat ada order baru lunas, konflik stok telat, atau klaim garansi 6 jam masuk.
 */
export async function notifyOwnerAlert(input: {
  title: string;
  lines: string[];
  linkPath?: string;
}): Promise<{ telegramSent: boolean; emailSent: boolean }> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://tikafresh.id"
  ).replace(/\/$/, "");
  const fullLink = input.linkPath ? `${baseUrl}${input.linkPath}` : null;
  const messageText = [
    `*${input.title}*`,
    ...input.lines,
    fullLink ? `Buka Dashboard: ${fullLink}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  let telegramSent = false;
  let emailSent = false;

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (botToken && chatId) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
            parse_mode: "Markdown",
          }),
        },
      );
      telegramSent = res.ok;
    } catch {
      telegramSent = false;
    }
  }

  const ownerEmail = process.env.OWNER_ALERT_EMAIL?.trim();
  if (ownerEmail) {
    const emailRes = await sendTransactionalEmail({
      to: ownerEmail,
      subject: `[Alert Tika Fresh] ${input.title}`,
      text: messageText.replace(/\*/g, ""),
      html: `
        <div style="font-family: sans-serif; color: #163d28; max-width: 520px; padding: 16px; border: 1px solid #cfe0d2; border-radius: 10px;">
          <h3 style="margin: 0 0 10px;">${input.title}</h3>
          <ul style="margin: 0 0 14px; padding-left: 18px; font-size: 13px; line-height: 1.6;">
            ${input.lines.map((l) => `<li>${l}</li>`).join("")}
          </ul>
          ${fullLink ? `<a href="${fullLink}" style="display: inline-block; background: #163d28; color: #fff; text-decoration: none; padding: 8px 14px; border-radius: 6px; font-size: 12px; font-weight: 600;">Buka Admin Dashboard</a>` : ""}
        </div>
      `,
    }).catch(() => ({ sent: false }));
    emailSent = emailRes.sent;
  }

  return { telegramSent, emailSent };
}
