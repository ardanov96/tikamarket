import type { ShippingProvider } from "./base";
import { BiteshipProvider, StaticFallbackProvider } from "./biteship";

export * from "./base";

export function getShippingProvider(): ShippingProvider {
  const apiKey = process.env.BITESHIP_API_KEY?.trim();
  if (apiKey) {
    return new BiteshipProvider(apiKey);
  }
  return new StaticFallbackProvider();
}
