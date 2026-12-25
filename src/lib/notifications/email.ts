import nodemailer from "nodemailer";
import { ORDER_STATUS_LABELS, CLAIM_STATUS_LABELS } from "@/lib/labels";
import { formatRupiah } from "@/lib/utils";

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://tikafresh.id").replace(
    /\/$/,
    "",
  );
}

/**
 * Mengirim email transaksional melalui Resend API (jika RESEND_API_KEY tersedia)
 * atau SMTP standar (Hostinger Webmail / Nodemailer). Non-blocking jika belum dikonfigurasi.
 */
export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<{ sent: boolean; provider?: string; reason?: string }> {
  const to = input.to.trim();
  if (!to || !to.includes("@")) {
    return { sent: false, reason: "Alamat email tujuan kosong atau tidak valid" };
  }

  const from =
    process.env.SMTP_FROM?.trim() || "Tika Fresh <halo@tikafresh.id>";
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: input.subject,
          text: input.text,
          html: input.html,
        }),
      });
      if (!res.ok) {
        return { sent: false, provider: "resend", reason: await res.text() };
      }
      return { sent: true, provider: "resend" };
    } catch (err) {
      return {
        sent: false,
        provider: "resend",
        reason: err instanceof Error ? err.message : "Resend error",
      };
    }
  }

  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT || 465);

  if (!host || !user || !pass) {
    return {
      sent: false,
      reason: "SMTP_HOST / RESEND_API_KEY belum dikonfigurasi",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return { sent: true, provider: "smtp" };
  } catch (err) {
    return {
      sent: false,
      provider: "smtp",
      reason: err instanceof Error ? err.message : "SMTP error",
    };
  }
}

export async function sendCustomerOrderEmail(input: {
  to?: string | null;
  orderNumber: string;
  customerName: string;
  status: string;
  totalIdr: number;
  courierCode?: string | null;
  courierService?: string | null;
  trackingNumber?: string | null;
  scheduledDeliveryDate?: string | null;
  eventTitle: string;
}) {
  if (!input.to) return { sent: false, reason: "Customer tidak mengisi email" };
  const statusLabel = ORDER_STATUS_LABELS[input.status] ?? input.status;
  const trackUrl = `${getAppUrl()}/lacak?orderNumber=${encodeURIComponent(input.orderNumber)}`;

  const subject = `[Tika Fresh] ${input.eventTitle} — #${input.orderNumber}`;
  const text = [
    `Halo ${input.customerName},`,
    "",
    `${input.eventTitle} untuk pesanan #${input.orderNumber}.`,
    `Status Pesanan: ${statusLabel}`,
    `Total Pembayaran: ${formatRupiah(input.totalIdr)}`,
    input.courierCode
      ? `Kurir: ${input.courierCode.toUpperCase()} (${input.courierService ?? "-"})`
      : null,
    input.scheduledDeliveryDate
      ? `Jadwal Kirim: ${input.scheduledDeliveryDate}`
      : null,
    input.trackingNumber ? `Nomor Resi: ${input.trackingNumber}` : null,
    "",
    `Lacak status pengiriman di: ${trackUrl}`,
    "",
    "Garansi Kesegaran 6 Jam: jika buah/produk dingin tiba rusak, ajukan klaim langsung melalui halaman Lacak Pesanan.",
    "— Tim Tika Fresh Pupuan, Bali",
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: sans-serif; color: #163d28; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #cfe0d2; border-radius: 12px;">
      <h2 style="margin: 0 0 8px; color: #163d28;">${input.eventTitle}</h2>
      <p style="margin: 0 0 16px; font-size: 14px;">Halo <strong>${input.customerName}</strong>, berikut pembaruan pesanan Anda dari Kebun Pupuan:</p>
      <div style="background: #f4f8f4; padding: 14px; border-radius: 8px; font-size: 13px; line-height: 1.6;">
        <div><strong>Nomor Order:</strong> #${input.orderNumber}</div>
        <div><strong>Status:</strong> ${statusLabel}</div>
        <div><strong>Total:</strong> ${formatRupiah(input.totalIdr)}</div>
        ${input.courierCode ? `<div><strong>Kurir:</strong> ${input.courierCode.toUpperCase()} (${input.courierService ?? "-"})</div>` : ""}
        ${input.scheduledDeliveryDate ? `<div><strong>Jadwal Kirim:</strong> ${input.scheduledDeliveryDate}</div>` : ""}
        ${input.trackingNumber ? `<div><strong>Nomor Resi:</strong> <code>${input.trackingNumber}</code></div>` : ""}
      </div>
      <p style="margin: 18px 0;">
        <a href="${trackUrl}" style="display: inline-block; background: #c86d2d; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 13px;">Lacak Pesanan</a>
      </p>
      <p style="margin: 0; font-size: 12px; color: #4b6b56;">Garansi Kesegaran 6 Jam: laporkan kendala kondisi paket melalui halaman Lacak Pesanan maksimal 6 jam setelah diterima.</p>
    </div>
  `;

  return sendTransactionalEmail({ to: input.to, subject, text, html });
}

export async function sendCustomerClaimEmail(input: {
  to?: string | null;
  orderNumber: string;
  customerName: string;
  status: string;
  refundAmountIdr: number;
  adminNotes?: string | null;
}) {
  if (!input.to) return { sent: false, reason: "Customer tidak mengisi email" };
  const statusLabel = CLAIM_STATUS_LABELS[input.status] ?? input.status;
  const trackUrl = `${getAppUrl()}/lacak?orderNumber=${encodeURIComponent(input.orderNumber)}`;

  const subject = `[Tika Fresh] Update Klaim Garansi #${input.orderNumber}`;
  const text = [
    `Halo ${input.customerName},`,
    "",
    `Pengajuan klaim garansi kesegaran 6 jam untuk order #${input.orderNumber} telah ditinjau.`,
    `Status Klaim: ${statusLabel}`,
    input.refundAmountIdr > 0
      ? `Nominal Refund: ${formatRupiah(input.refundAmountIdr)}`
      : null,
    input.adminNotes ? `Catatan Tim Kami: ${input.adminNotes}` : null,
    "",
    `Lihat detail di: ${trackUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
    <div style="font-family: sans-serif; color: #163d28; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #cfe0d2; border-radius: 12px;">
      <h2 style="margin: 0 0 8px; color: #163d28;">Update Klaim Garansi Kesegaran</h2>
      <p style="margin: 0 0 14px; font-size: 14px;">Halo <strong>${input.customerName}</strong>, tim kami telah meninjau klaim untuk pesanan <strong>#${input.orderNumber}</strong>:</p>
      <div style="background: #f4f8f4; padding: 14px; border-radius: 8px; font-size: 13px; line-height: 1.6;">
        <div><strong>Status Klaim:</strong> ${statusLabel}</div>
        ${input.refundAmountIdr > 0 ? `<div><strong>Nominal Refund:</strong> ${formatRupiah(input.refundAmountIdr)}</div>` : ""}
        ${input.adminNotes ? `<div><strong>Catatan:</strong> ${input.adminNotes}</div>` : ""}
      </div>
      <p style="margin: 18px 0 0;">
        <a href="${trackUrl}" style="display: inline-block; background: #163d28; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 13px;">Lihat Status di Lacak Pesanan</a>
      </p>
    </div>
  `;

  return sendTransactionalEmail({ to: input.to, subject, text, html });
}
