export type NotificationEventName =
  | "order.booked"
  | "payment.received"
  | "order.ready"
  | "order.handed_over";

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

export type NotificationEvent =
  | { name: "order.booked"; data: OrderBookedEvent }
  | { name: "payment.received"; data: PaymentReceivedEvent }
  | { name: "order.ready"; data: OrderReadyEvent }
  | { name: "order.handed_over"; data: OrderHandedOverEvent };

export interface DispatchResult {
  success: boolean;
  providerMsgId?: string;
  error?: string;
}
