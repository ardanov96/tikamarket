export type ShippingSegment = "local_instant" | "domestic_perishable";
export type StorageType = "ambient" | "chiller" | "frozen";

export interface RateItemInput {
  name: string;
  quantity: number;
  weightGrams: number;
  priceIdr: number;
  storageType: StorageType;
  shelfLifeDays: number;
}

export interface GetRatesInput {
  segment: ShippingSegment;
  destinationPostalCode?: string;
  destinationAreaId?: string;
  destinationLat?: number;
  destinationLng?: number;
  items: RateItemInput[];
  packagingWeightGrams: number;
}

export interface ShippingRateOption {
  provider: string;
  courierCode: string;
  courierService: string;
  serviceLabel: string;
  priceIdr: number;
  etdLabel: string;
  supportsColdChain: boolean;
  segment: ShippingSegment;
}

export interface CreateShipmentInput {
  orderNumber: string;
  courierCode: string;
  courierService: string;
  recipient: {
    name: string;
    phone: string;
    address: string;
    postalCode: string;
    lat?: number;
    lng?: number;
    notes?: string;
  };
  items: RateItemInput[];
  packagingWeightGrams?: number;
  totalWeightGrams: number;
}

export interface ShipmentResult {
  externalShipmentId: string;
  trackingNumber: string;
  courierCode: string;
  status: string;
}

export interface TrackingEvent {
  timestamp: string;
  status: string;
  note: string;
}

export interface TrackingResult {
  trackingNumber: string;
  courierCode: string;
  status: string;
  history: TrackingEvent[];
}

export interface ShippingProvider {
  readonly name: string;
  getRates(input: GetRatesInput): Promise<ShippingRateOption[]>;
  createShipment(input: CreateShipmentInput): Promise<ShipmentResult>;
  trackShipment(
    trackingNumber: string,
    courierCode: string,
  ): Promise<TrackingResult>;
}
