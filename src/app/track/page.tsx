import CustomerTrackingPortal from "@/components/CustomerTrackingPortal";

export default function TrackPage({
  searchParams,
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  const initial = typeof searchParams?.q === "string" ? searchParams.q : "";
  return <CustomerTrackingPortal initialOrderNumber={initial} />;
}
