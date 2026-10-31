import type { Prisma } from "@prisma/client";
import { formatOrderNumber, periodOf } from "./pure";

/**
 * Collision-proof numbering. A single atomic INSERT ... ON CONFLICT DO UPDATE
 * row-locks the (location, month) counter until the surrounding transaction
 * ends, so two simultaneous orders get different sequence numbers.
 */
export async function nextOrderNumber(
  tx: Prisma.TransactionClient,
  locationId: string,
  locationCode: string,
  now = new Date()
): Promise<string> {
  const period = periodOf(now);
  const rows = await tx.$queryRaw<{ lastSeq: number }[]>`
    INSERT INTO "OrderCounter" ("locationId", "period", "lastSeq")
    VALUES (${locationId}, ${period}, 1)
    ON CONFLICT ("locationId", "period")
    DO UPDATE SET "lastSeq" = "OrderCounter"."lastSeq" + 1
    RETURNING "lastSeq"`;
  return formatOrderNumber(locationCode, now, rows[0].lastSeq);
}

export async function nextInvoiceNumber(
  tx: Prisma.TransactionClient,
  locationId: string,
  prefix: string
): Promise<string> {
  const rows = await tx.$queryRaw<{ lastSeq: number }[]>`
    INSERT INTO "InvoiceCounter" ("locationId", "lastSeq") VALUES (${locationId}, 1)
    ON CONFLICT ("locationId") DO UPDATE SET "lastSeq" = "InvoiceCounter"."lastSeq" + 1
    RETURNING "lastSeq"`;
  return `${prefix}-${String(rows[0].lastSeq).padStart(5, "0")}`;
}
