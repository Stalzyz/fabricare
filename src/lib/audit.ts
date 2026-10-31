import type { Prisma } from "@prisma/client";
import { db } from "./db";

export interface AuditInput {
  organizationId: string;
  userId?: string | null;
  locationId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
}

type Client = Prisma.TransactionClient | typeof db;

/** Pass `tx` to write the audit row in the same transaction as the change. */
export async function audit(input: AuditInput, client: Client = db) {
  await client.auditLog.create({
    data: {
      organizationId: input.organizationId,
      userId: input.userId ?? null,
      locationId: input.locationId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      before: (input.before ?? undefined) as Prisma.InputJsonValue | undefined,
      after: (input.after ?? undefined) as Prisma.InputJsonValue | undefined,
      ip: input.ip ?? null,
    },
  });
}
