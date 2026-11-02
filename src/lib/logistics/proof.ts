import { createHash, randomInt, timingSafeEqual } from "crypto";
import { z } from "zod";

// Handover confirmation by OTP, signature or manifest scan.
export const proofSchema = z.union([
  z.object({ method: z.literal("OTP"), otp: z.string().length(6) }),
  z.object({ method: z.literal("SIGNATURE"), signatureUrl: z.string().min(1) }),
  z.object({ method: z.literal("SCAN"), manifestNumber: z.string().min(3) }),
  z.object({ proofMethod: z.literal("OTP"), otp: z.string().length(6) }).transform((d) => ({
    method: "OTP" as const,
    otp: d.otp,
  })),
  z.object({ proofMethod: z.literal("SIGNATURE"), signature: z.string().min(1) }).transform((d) => ({
    method: "SIGNATURE" as const,
    signatureUrl: d.signature,
  })),
]);
export type Proof = { method: "OTP"; otp: string } | { method: "SIGNATURE"; signatureUrl: string } | { method: "SCAN"; manifestNumber: string };

export const newOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const hashOtp = (otp: string) => createHash("sha256").update(otp).digest("hex");

/** True when the proof is acceptable for this handover step. */
export function verifyProof(proof: Proof, expectedOtpHash: string | null, manifestNumber: string): boolean {
  if (proof.method === "SIGNATURE") return true; // evidence is stored with the manifest
  if (proof.method === "SCAN") return proof.manifestNumber === manifestNumber;
  if (!expectedOtpHash || !proof.otp) return false;
  const a = Buffer.from(hashOtp(proof.otp));
  const b = Buffer.from(expectedOtpHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** What is stored for audit: never the OTP itself. */
export function proofRecord(proof: Proof, userId: string) {
  return {
    method: proof.method,
    ...(proof.method === "SIGNATURE" ? { signatureUrl: proof.signatureUrl } : {}),
    userId,
    at: new Date().toISOString(),
  };
}
