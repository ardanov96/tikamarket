import {
  ChannelAdapter,
  type ChannelAdapterConfig,
  type ChannelStockUpdateInput,
  type ChannelStockUpdateResult,
  type ChannelValidationResult,
} from "@/lib/integrations/base";

/**
 * Adapter Paxel Market (Semi-Auto + Unified Stock Deduction).
 * Karena pengelolaan listing & order Paxel Market dilakukan via aplikasi Paxel Merchant,
 * adapter ini menghitung kuota aman (masterStock - safetyBuffer) dan mencatat job sinkronisasi.
 */
export class PaxelMarketAdapter extends ChannelAdapter {
  readonly type = "paxel_market";
  readonly displayName = "Paxel Market";

  async validateCredentials(
    config: ChannelAdapterConfig,
  ): Promise<ChannelValidationResult> {
    const merchantName = config.credentials.merchantName?.trim();
    if (!merchantName) {
      return {
        valid: false,
        error: "Nama toko Paxel Merchant wajib diisi.",
      };
    }

    return {
      valid: true,
      metadata: {
        merchantName,
        mode: "semi_auto_unified_stock",
      },
    };
  }

  async updateStock(
    config: ChannelAdapterConfig,
    input: ChannelStockUpdateInput,
  ): Promise<ChannelStockUpdateResult> {
    const configBuffer = Number(config.config.safetyBuffer ?? 0);
    const buffer = input.safetyBuffer ?? (Number.isFinite(configBuffer) ? configBuffer : 0);
    const pushedStock = Math.max(0, input.masterStock - buffer);

    return {
      pushedStock,
      mode: "manual_alert",
      note: `Kuota disarankan untuk Paxel Merchant App: ${pushedStock} unit (stok pusat ${input.masterStock}, buffer ${buffer}).`,
    };
  }
}
