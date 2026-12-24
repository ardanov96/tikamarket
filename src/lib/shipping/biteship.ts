import type {
  CreateShipmentInput,
  GetRatesInput,
  ShipmentResult,
  ShippingProvider,
  ShippingRateOption,
  TrackingResult,
} from "./base";

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

/**
 * Provider Biteship untuk pengiriman domestik:
 * - local_instant: GoSend & GrabExpress (Bali)
 * - domestic_perishable: Paxel (Same-Day / Next-Day / Frozen-Chiller)
 */
export class BiteshipProvider implements ShippingProvider {
  readonly name = "biteship";

  constructor(private readonly apiKey: string) {}

  async getRates(input: GetRatesInput): Promise<ShippingRateOption[]> {
    const couriers =
      input.segment === "local_instant" ? "gojek,grab" : "paxel";

    const totalItemWeight = input.items.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0,
    );
    const totalWeight = Math.max(100, totalItemWeight + input.packagingWeightGrams);

    const originLat = Number(process.env.STORE_ORIGIN_LAT ?? -8.3167);
    const originLng = Number(process.env.STORE_ORIGIN_LNG ?? 115.0167);
    const originPostalCode = Number(process.env.STORE_ORIGIN_POSTAL_CODE ?? 82163);

    const body: Record<string, unknown> = {
      couriers,
      items: [
        {
          name: "Produk Segar Tika Fresh",
          description: "Hasil perkebunan Pupuan Bali (Perishable)",
          value: input.items.reduce(
            (sum, i) => sum + i.priceIdr * i.quantity,
            0,
          ),
          weight: totalWeight,
          quantity: 1,
        },
      ],
    };

    if (
      input.segment === "local_instant" &&
      input.destinationLat !== undefined &&
      input.destinationLng !== undefined
    ) {
      body.origin_latitude = originLat;
      body.origin_longitude = originLng;
      body.destination_latitude = input.destinationLat;
      body.destination_longitude = input.destinationLng;
    } else {
      body.origin_postal_code = originPostalCode;
      if (input.destinationAreaId) {
        body.destination_area_id = input.destinationAreaId;
      } else if (input.destinationPostalCode) {
        body.destination_postal_code = Number(input.destinationPostalCode);
      }
    }

    const res = await fetch(`${BITESHIP_BASE_URL}/rates/couriers`, {
      method: "POST",
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Biteship rates error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      pricing?: Array<{
        courier_code: string;
        courier_service_code: string;
        courier_service_name: string;
        price: number;
        duration: string;
      }>;
    };

    return (data.pricing ?? []).map((p) => ({
      provider: this.name,
      courierCode: p.courier_code,
      courierService: p.courier_service_code,
      serviceLabel: `${p.courier_code.toUpperCase()} - ${p.courier_service_name}`,
      priceIdr: Math.round(p.price),
      etdLabel: p.duration,
      supportsColdChain: p.courier_code === "paxel",
      segment: input.segment,
    }));
  }

  async createShipment(input: CreateShipmentInput): Promise<ShipmentResult> {
    const originLat = Number(process.env.STORE_ORIGIN_LAT ?? -8.3167);
    const originLng = Number(process.env.STORE_ORIGIN_LNG ?? 115.0167);
    const originPostalCode = Number(process.env.STORE_ORIGIN_POSTAL_CODE ?? 82163);

    const cleanPostal = input.recipient.postalCode.replace(/\D/g, "");
    const destinationPostal = cleanPostal.length >= 5 ? Number(cleanPostal) : 80361;

    const shipmentItems = input.items.map((item) => ({
      name: item.name,
      description: `Simpan ${item.storageType}`,
      value: item.priceIdr,
      quantity: item.quantity,
      weight: item.weightGrams,
    }));

    if (input.packagingWeightGrams && input.packagingWeightGrams > 0) {
      shipmentItems.push({
        name: "Kemasan Pelindung / Thermal & Ice Gel",
        description: "Pelindung suhu pengiriman perishable",
        value: 0,
        quantity: 1,
        weight: input.packagingWeightGrams,
      });
    }

    const payload: Record<string, unknown> = {
      origin_contact_name: process.env.STORE_ORIGIN_NAME ?? "Tika Fresh Pupuan",
      origin_contact_phone: process.env.STORE_ORIGIN_PHONE ?? "085645454897",
      origin_address:
        process.env.STORE_ORIGIN_ADDRESS ??
        "Desa Pupuan, Kec. Pupuan, Tabanan, Bali",
      origin_postal_code: originPostalCode,
      origin_coordinate: {
        latitude: originLat,
        longitude: originLng,
      },
      destination_contact_name: input.recipient.name,
      destination_contact_phone: input.recipient.phone,
      destination_address: input.recipient.address,
      destination_postal_code: destinationPostal,
      courier_company: input.courierCode,
      courier_type: input.courierService,
      delivery_type: "now",
      order_note: input.recipient.notes ?? `Order ${input.orderNumber}`,
      items: shipmentItems,
    };

    if (
      input.recipient.lat !== undefined &&
      input.recipient.lng !== undefined
    ) {
      payload.destination_coordinate = {
        latitude: input.recipient.lat,
        longitude: input.recipient.lng,
      };
    }

    const res = await fetch(`${BITESHIP_BASE_URL}/orders`, {
      method: "POST",
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Biteship create order error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      id: string;
      courier?: { waybill_id?: string; company?: string };
      status?: string;
    };

    return {
      externalShipmentId: data.id,
      trackingNumber: data.courier?.waybill_id ?? data.id,
      courierCode: data.courier?.company ?? input.courierCode,
      status: data.status ?? "confirmed",
    };
  }

  async trackShipment(
    trackingNumber: string,
    courierCode: string,
  ): Promise<TrackingResult> {
    const res = await fetch(
      `${BITESHIP_BASE_URL}/trackings/${encodeURIComponent(trackingNumber)}/couriers/${encodeURIComponent(courierCode)}`,
      {
        headers: { Authorization: this.apiKey },
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Biteship tracking error (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as {
      waybill_id?: string;
      courier?: { company?: string };
      status?: string;
      history?: Array<{
        updated_at?: string;
        status?: string;
        note?: string;
      }>;
    };

    return {
      trackingNumber: data.waybill_id ?? trackingNumber,
      courierCode: data.courier?.company ?? courierCode,
      status: data.status ?? "in_transit",
      history: (data.history ?? []).map((h) => ({
        timestamp: h.updated_at ?? new Date().toISOString(),
        status: h.status ?? "update",
        note: h.note ?? "",
      })),
    };
  }
}

/**
 * Fallback estimasi lokal saat BITESHIP_API_KEY belum diisi di environment dev.
 */
export class StaticFallbackProvider implements ShippingProvider {
  readonly name = "static_fallback";

  async getRates(input: GetRatesInput): Promise<ShippingRateOption[]> {
    const totalWeightKg = Math.max(
      1,
      Math.ceil(
        (input.items.reduce((s, i) => s + i.weightGrams * i.quantity, 0) +
          input.packagingWeightGrams) /
          1000,
      ),
    );

    if (input.segment === "local_instant") {
      return [
        {
          provider: this.name,
          courierCode: "gojek",
          courierService: "instant",
          serviceLabel: "GoSend Instant (Estimasi)",
          priceIdr: 25000,
          etdLabel: "1 - 3 jam",
          supportsColdChain: false,
          segment: "local_instant",
        },
        {
          provider: this.name,
          courierCode: "grab",
          courierService: "same_day",
          serviceLabel: "GrabExpress Same-Day (Estimasi)",
          priceIdr: 18000,
          etdLabel: "Hari yang sama",
          supportsColdChain: false,
          segment: "local_instant",
        },
      ];
    }

    return [
      {
        provider: this.name,
        courierCode: "paxel",
        courierService: "sameday",
        serviceLabel: "Paxel Same-Day / Next-Day (Estimasi)",
        priceIdr: 28000 * totalWeightKg,
        etdLabel: "1 hari (Cold Chain Ready)",
        supportsColdChain: true,
        segment: "domestic_perishable",
      },
      {
        provider: this.name,
        courierCode: "paxel",
        courierService: "frozen",
        serviceLabel: "Paxel Chiller / Frozen (Estimasi)",
        priceIdr: 35000 * totalWeightKg,
        etdLabel: "1 hari (Suhu Terjaga)",
        supportsColdChain: true,
        segment: "domestic_perishable",
      },
    ];
  }

  async createShipment(input: CreateShipmentInput): Promise<ShipmentResult> {
    return {
      externalShipmentId: `DEV-${input.orderNumber}`,
      trackingNumber: `DEV-AWB-${Date.now()}`,
      courierCode: input.courierCode,
      status: "confirmed",
    };
  }

  async trackShipment(
    trackingNumber: string,
    courierCode: string,
  ): Promise<TrackingResult> {
    return {
      trackingNumber,
      courierCode,
      status: "allocated",
      history: [
        {
          timestamp: new Date().toISOString(),
          status: "allocated",
          note: "Simulasi tracking (mode development tanpa BITESHIP_API_KEY).",
        },
      ],
    };
  }
}

export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
