import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "./db";
import { audit } from "./audit";
import type { Actor, Grant } from "./scope";

const SESSION_COOKIE = "session";
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return new TextEncoder().encode(s);
}

const hash = (code: string) => createHash("sha256").update(code).digest("hex");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return timingSafeEqual(keyBuf, derivedBuf);
}

export { normalizeMobile } from "./mobile";

export async function requestOtp(mobile: string) {
  const user = await db.user.findUnique({ where: { mobile } });
  // Same response whether or not the user exists (no account enumeration).
  if (!user || !user.isActive || user.deletedAt) return;

  const recent = await db.otpCode.count({
    where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= 3) return; // rate limit: 3 per minute

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.otpCode.create({
    data: { userId: user.id, codeHash: hash(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });
  if (process.env.OTP_DEV_MODE === "true") console.log(`[DEV OTP] ${mobile}: ${code}`);
  // TODO(Phase 5): deliver via WhatsApp / SMS provider.
}

export async function verifyOtp(mobile: string, code: string, ip?: string) {
  const user = await db.user.findUnique({ where: { mobile } });
  if (!user || !user.isActive || user.deletedAt) return null;

  const otp = await db.otpCode.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.attempts >= MAX_ATTEMPTS) return null;

  const ok = timingSafeEqual(Buffer.from(hash(code)), Buffer.from(otp.codeHash));
  if (!ok) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return null;
  }
  await db.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } });
  await audit({ organizationId: user.organizationId, userId: user.id, action: "LOGIN", entity: "User", entityId: user.id, ip });

  return createSessionToken(user.id, user.organizationId);
}

export async function createSessionToken(userId: string, organizationId: string, roleKey = "STAFF") {
  return new SignJWT({ org: organizationId, roleKey })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
}

export async function setSessionCookie(token: string) {
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 3600,
  });
}

export async function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE);
}

/** Loads the current user's grants fresh from the DB on every request. */
export async function getActor(): Promise<Actor | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  let userId: string, org: string;
  try {
    const { payload } = await jwtVerify(token, secret());
    userId = payload.sub as string;
    org = payload.org as string;
  } catch {
    return null;
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      locations: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
    },
  });
  if (!user || !user.isActive || user.deletedAt) return null;

  const grants: Grant[] = user.locations.map((ul) => {
    const perms = new Set(ul.role.permissions.map((rp) => rp.permission.key));
    ul.extraPermissions.forEach((p) => perms.add(p));
    ul.revokedPermissions.forEach((p) => perms.delete(p));
    return {
      locationId: ul.locationId,
      allLocations: ul.role.allLocations,
      permissions: [...perms],
      startDate: ul.startDate,
      endDate: ul.endDate,
    };
  });
  return {
    userId: user.id,
    organizationId: org,
    name: user.name,
    mobile: user.mobile,
    roleKey: user.locations[0]?.role?.key || "SUPER_ADMIN",
    grants,
  };
}
