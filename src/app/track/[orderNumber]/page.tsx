import CustomerTrackingPortal from "@/components/CustomerTrackingPortal";

export default function OrderTrackingDeepLinkPage({ params }: { params: { orderNumber: string } }) {
  return <CustomerTrackingPortal initialOrderNumber={params.orderNumber} />;
}
