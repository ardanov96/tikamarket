import { ChannelAdapter } from "@/lib/integrations/base";
import { PaxelMarketAdapter } from "@/lib/integrations/paxel-market";

const adapters = new Map<string, ChannelAdapter>();

adapters.set("paxel_market", new PaxelMarketAdapter());

export function getChannelAdapter(type: string): ChannelAdapter | null {
  return adapters.get(type) ?? null;
}

export function listChannelAdapters(): ChannelAdapter[] {
  return Array.from(adapters.values());
}
