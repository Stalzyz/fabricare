import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { assertCanView, loadManifest, publicManifest } from "@/lib/logistics/access";

export const GET = route(async (_req, actor, { params }) => {
  const m = await loadManifest(params.id, actor.organizationId);
  assertCanView(actor, m);
  return NextResponse.json({ manifest: publicManifest(m) });
});
