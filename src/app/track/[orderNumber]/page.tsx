"use client";

import CustomerTrackingPortal from "../page";

export default function OrderTrackingDeepLinkPage({ params }: { params: { orderNumber: string } }) {
  return <CustomerTrackingPortal initialOrderNumber={params.orderNumber} />;
}
