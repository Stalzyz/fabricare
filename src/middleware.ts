import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "session";

const PROTECTED_PAGE_PREFIXES = [
  "/admin",
  "/pos",
  "/factory",
  "/driver",
  "/pickup-point",
  "/orders",
];

const PROTECTED_API_PREFIXES = [
  "/api/admin",
  "/api/pickup-point",
  "/api/factory",
  "/api/finance",
  "/api/orders",
  "/api/locations",
  "/api/manifests",
  "/api/customers",
  "/api/drivers",
  "/api/vehicles",
  "/api/categories",
  "/api/offers",
];

async function getSessionPayload(token: string | undefined): Promise<{ roleKey?: string } | null> {
  if (!token) return null;
  const secretStr = process.env.SESSION_SECRET;
  if (!secretStr || secretStr.length < 32) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secretStr));
    return { roleKey: typeof payload.roleKey === "string" ? payload.roleKey : undefined };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some((p) => pathname.startsWith(p));
  const isProtectedApi = PROTECTED_API_PREFIXES.some((p) => pathname.startsWith(p));

  if (!isProtectedPage && !isProtectedApi) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await getSessionPayload(token);

  if (!session) {
    if (isProtectedApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  const isAdminRole = session.roleKey === "SUPER_ADMIN" || session.roleKey === "ADMIN";
  if (isAdminRoute && !isAdminRole) {
    if (isProtectedApi) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/pickup-point", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/pos/:path*",
    "/factory/:path*",
    "/driver/:path*",
    "/pickup-point/:path*",
    "/orders/:path*",
    "/api/admin/:path*",
    "/api/pickup-point/:path*",
    "/api/factory/:path*",
    "/api/finance/:path*",
    "/api/orders/:path*",
    "/api/locations/:path*",
    "/api/manifests/:path*",
    "/api/customers/:path*",
    "/api/drivers/:path*",
    "/api/vehicles/:path*",
    "/api/categories/:path*",
    "/api/offers/:path*",
  ],
};
