export interface ChannelValidationResult {
  valid: boolean;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface ChannelAdapterConfig {
  credentials: Record<string, string>;
  config: Record<string, unknown>;
}

export interface ChannelStockUpdateInput {
  externalProductId: string;
  masterStock: number;
  safetyBuffer?: number;
}

export interface ChannelStockUpdateResult {
  pushedStock: number;
  mode: "api" | "manual_alert";
  note?: string;
}

export abstract class ChannelAdapter {
  abstract readonly type: string;
  abstract readonly displayName: string;

  abstract validateCredentials(
    config: ChannelAdapterConfig,
  ): Promise<ChannelValidationResult>;

  abstract updateStock(
    config: ChannelAdapterConfig,
    input: ChannelStockUpdateInput,
  ): Promise<ChannelStockUpdateResult>;
}
