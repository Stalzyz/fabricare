import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeMobile, requestOtp } from "@/lib/auth";

export async function POST(req: Request) {
  const { mobile } = z.object({ mobile: z.string() }).parse(await req.json());
  const m = normalizeMobile(mobile);
  if (m) await requestOtp(m);
  // Always the same response: no account enumeration.
  return NextResponse.json({ ok: true });
}
