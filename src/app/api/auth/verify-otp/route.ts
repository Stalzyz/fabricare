import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeMobile, setSessionCookie, verifyOtp } from "@/lib/auth";

export async function POST(req: Request) {
  const { mobile, code } = z.object({ mobile: z.string(), code: z.string().length(6) }).parse(await req.json());
  const m = normalizeMobile(mobile);
  const token = m ? await verifyOtp(m, code, req.headers.get("x-forwarded-for") ?? undefined) : null;
  if (!token) return NextResponse.json({ error: "Invalid or expired code" }, { status: 401 });
  await setSessionCookie(token);
  return NextResponse.json({ ok: true });
}
