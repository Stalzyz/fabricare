import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { POLICIES_REGISTRY } from "@/lib/policies";
import { PolicyLayout } from "@/components/policies/PolicyLayout";

const policy = POLICIES_REGISTRY["delivery-collection-policy"];

export const metadata: Metadata = {
  title: `${policy.title} | ESSDEE FABRICARE (India)`,
  description: policy.summary,
  openGraph: {
    title: `${policy.title} | ESSDEE FABRICARE`,
    description: policy.summary,
    type: "website",
  },
};

export default function DeliveryCollectionPolicyPage() {
  if (!policy) notFound();
  return <PolicyLayout policy={policy} />;
}

