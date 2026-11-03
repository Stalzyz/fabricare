export type NotificationEventName =
  | "order.booked"
  | "payment.received"
  | "order.ready"
  | "order.handed_over"
  | "qc.defect_flagged"
  | "manifest.dispatched"
  | "drawer.closed";

export interface OrderBookedEvent {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  locationName: string;
  locationAddress?: string | null;
  locationPhone?: string | null;
  itemCount: number;
  services: string[];
  totalPaise: number;
  paidPaise: number;
  duePaise: number;
  promisedAt?: Date | null;
  digitalBillUrl: string;
}

export interface PaymentReceivedEvent {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  amountPaise: number;
  totalPaise: number;
  paidPaise: number;
  duePaise: number;
  method: string;
  receiptNumber?: string | null;
}

export interface OrderReadyEvent {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  locationName: string;
  locationAddress?: string | null;
  locationPhone?: string | null;
  itemCount: number;
  duePaise: number;
  collectionUrl: string;
  pickupOtp?: string | null;
  upiIntentUrl?: string | null;
}

export interface OrderHandedOverEvent {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  itemCount: number;
  feedbackUrl?: string;
}

export interface QcDefectFlaggedEvent {
  garmentId: string;
  tagCode: string;
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  garmentType: string;
  defectDescription: string;
  photoUrl?: string | null;
  extraPaise?: number;
  decisionUrl: string;
  inspectorName?: string;
}

export interface ManifestDispatchedEvent {
  manifestId: string;
  manifestNumber: string;
  organizationId: string;
  sourceLocationName: string;
  destinationLocationName: string;
  driverName: string;
  driverMobile: string;
  vehicleNumber?: string | null;
  receiverOtp: string;
  hamperCount: number;
  garmentCount: number;
  dispatchTime: string;
  factoryEmail?: string | null;
  manifestUrl?: string;
}

export interface DrawerClosedEvent {
  sessionId: string;
  organizationId: string;
  locationId: string;
  locationName: string;
  cashierName: string;
  managerMobile?: string | null;
  financeEmail?: string | null;
  openingFloatPaise: number;
  expectedCashPaise: number;
  actualCashPaise: number;
  variancePaise: number;
  varianceType: "SHORTAGE" | "BALANCED" | "EXCESS";
  auditDate: string;
}

export interface StoreOrderReadyEvent {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  customerName: string;
  customerMobile: string;
  storeName: string;
  storeCode: string;
  storeEmail: string;
  storeAddress?: string | null;
  storePhone?: string | null;
  garmentCount: number;
  garments: Array<{
    tagCode: string;
    garmentType: string;
    serviceKey: string;
    colour?: string | null;
  }>;
  finishedAt: string;
}

export type NotificationEvent =
  | { name: "order.booked"; data: OrderBookedEvent }
  | { name: "payment.received"; data: PaymentReceivedEvent }
  | { name: "order.ready"; data: OrderReadyEvent }
  | { name: "order.handed_over"; data: OrderHandedOverEvent }
  | { name: "qc.defect_flagged"; data: QcDefectFlaggedEvent }
  | { name: "manifest.dispatched"; data: ManifestDispatchedEvent }
  | { name: "drawer.closed"; data: DrawerClosedEvent }
  | { name: "store.order_ready_for_delivery"; data: StoreOrderReadyEvent };

export interface DispatchResult {
  success: boolean;
  providerMsgId?: string;
  error?: string;
}
