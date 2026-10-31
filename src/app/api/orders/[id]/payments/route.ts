import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { settlementFor } from "@/lib/orders/pure";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

const body = z.object({
  paymentLocationId: z.string(), // where the money is being taken
  amountPaise: z.number().int().positive(),
  method: z.enum(["CASH", "UPI", "CARD", "WALLET"]),
  reference: z.string().optional(),
});

export const POST = route(async (req, actor, { params }) => {
  const key = req.headers.get("idempotency-key");
  if (!key) return NextResponse.json({ error: "Idempotency-Key header required" }, { status: 400 });
  const input = body.parse(await req.json());
  assertLocationAccess(actor, "payment.take", input.paymentLocationId);

  // Replay of the same key returns the original payment, never a second charge.
  const prior = await db.payment.findUnique({ where: { idempotencyKey: key } });
  if (prior) return NextResponse.json({ payment: prior, replay: true });

  try {
    const result = await db.$transaction(async (tx) => {
      // Row lock so concurrent payments cannot overpay the same order.
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Order" WHERE "id" = ${params.id} AND "organizationId" = ${actor.organizationId} FOR UPDATE`;
      if (rows.length === 0) throw Object.assign(new Error("Order not found"), { http: 404 });
      const order = await tx.order.findUniqueOrThrow({
        where: { id: params.id },
        include: { customer: true },
      });

      const due = order.totalPaise - order.paidPaise;
      if (input.amountPaise > due) throw Object.assign(new Error(`Amount exceeds balance due (${due} paise)`), { http: 422 });

      const p = await tx.payment.create({
        data: {
          orderId: order.id,
          idempotencyKey: key,
          amountPaise: input.amountPaise,
          method: input.method,
          paymentLocationId: input.paymentLocationId,
          originLocationId: order.originLocationId, // revenue attribution never moves
          reference: input.reference,
          createdBy: actor.userId,
        },
      });
      await tx.order.update({ where: { id: order.id }, data: { paidPaise: { increment: input.amountPaise } } });

      const s = settlementFor(input.paymentLocationId, order.originLocationId, input.amountPaise);
      if (s) await tx.settlementEntry.create({ data: { paymentId: p.id, ...s } });

      await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: input.paymentLocationId, action: "CREATE", entity: "Payment", entityId: p.id, after: { orderId: order.id, amountPaise: p.amountPaise, method: p.method, settlement: !!s }, ip: req.headers.get("x-forwarded-for") }, tx);
      return { payment: p, order };
    });

    dispatchNotification({
      name: "payment.received",
      data: {
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        organizationId: actor.organizationId,
        customerName: result.order.customer.name,
        customerMobile: result.order.customer.mobile,
        customerEmail: result.order.customer.email,
        amountPaise: result.payment.amountPaise,
        totalPaise: result.order.totalPaise,
        paidPaise: result.order.paidPaise + result.payment.amountPaise,
        duePaise: result.order.totalPaise - (result.order.paidPaise + result.payment.amountPaise),
        method: result.payment.method,
      },
    }).catch(() => {});

    return NextResponse.json({ payment: result.payment }, { status: 201 });
  } catch (e: any) {
    if (e?.http) return NextResponse.json({ error: e.message }, { status: e.http });
    if (e?.code === "P2002") {
      // Lost an idempotency race: return the winner.
      const winner = await db.payment.findUnique({ where: { idempotencyKey: key } });
      if (winner) return NextResponse.json({ payment: winner, replay: true });
    }
    throw e;
  }
});
