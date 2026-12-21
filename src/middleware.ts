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

  const role = session.roleKey || "STAFF";
  const isAdminRole = role === "SUPER_ADMIN" || role === "ADMIN";
  const isFactoryRole = role === "FACTORY" || role === "PLANT_OPERATOR";
  const isDriverRole = role === "DRIVER" || role === "LOGISTICS";

  if (!isAdminRole) {
    const isAdminRoute =
      (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) &&
      !(pathname === "/api/admin/config" && req.method === "GET");
    const isFactoryRoute = pathname.startsWith("/factory") || pathname.startsWith("/api/factory");
    const isDriverRoute = pathname.startsWith("/driver") || pathname.startsWith("/api/drivers");
    const isCounterRoute = pathname.startsWith("/pos") || pathname.startsWith("/pickup-point") || pathname.startsWith("/api/pickup-point");

    let forbidden = false;
    let homePath = "/pickup-point";

    if (isFactoryRole) {
      homePath = "/factory";
      if (isAdminRoute || isDriverRoute || isCounterRoute) forbidden = true;
    } else if (isDriverRole) {
      homePath = "/driver";
      if (isAdminRoute || isFactoryRoute || isCounterRoute) forbidden = true;
    } else {
      homePath = "/pickup-point";
      if (isAdminRoute || isFactoryRoute || isDriverRoute) forbidden = true;
    }

    if (forbidden) {
      if (isProtectedApi) {
        return NextResponse.json({ error: "Forbidden: Role does not have access" }, { status: 403 });
      }
      return NextResponse.redirect(new URL(homePath, req.url));
    }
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
