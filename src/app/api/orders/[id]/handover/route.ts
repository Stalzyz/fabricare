import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { moveGarments, recomputeOrderStatuses } from "@/lib/logistics/db";
import { tagCodeFromScan } from "@/lib/logistics/pure";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

const body = z.object({ scans: z.array(z.string()).optional() }); // omit = all garments

/** Customer collection at the originating pickup point. Requires the balance to be paid. */
export const POST = route(async (req, actor, { params }) => {
  const input = body.parse(await req.json().catch(() => ({})));
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: params.id, organizationId: actor.organizationId, deletedAt: null },
      include: { garments: true, customer: true },
    });
    if (!order) throw new HttpError(404, "Order not found");
    assertLocationAccess(actor, "order.handover", order.originLocationId);

    const due = order.totalPaise - order.paidPaise;
    if (due > 0) throw new HttpError(422, `Balance due: ${due} paise`, { duePaise: due });

    const wanted = input.scans?.length ? new Set(input.scans.map(tagCodeFromScan)) : null;
    const selected = wanted ? order.garments.filter((g) => wanted.has(g.tagCode)) : order.garments;
    if (wanted && selected.length !== wanted.size) throw new HttpError(404, "A scanned tag does not belong to this order");

    const notReady = selected.filter(
      (g) => g.custodyState !== "READY_AT_PICKUP" || g.custodyLocationId !== order.originLocationId
    );
    if (notReady.length) {
      throw new HttpError(422, "Some garments are not ready at this pickup point", {
        garments: notReady.map((g) => ({ tagCode: g.tagCode, state: g.custodyState })),
      });
    }

    await moveGarments(tx, {
      garmentIds: selected.map((g) => g.id),
      from: ["READY_AT_PICKUP"],
      to: "HANDED_TO_CUSTOMER",
      locationId: order.originLocationId,
      userId: actor.userId,
      note: "Handed to customer",
    });
    await recomputeOrderStatuses(tx, [order.id], actor.userId, order.originLocationId, "Collected by customer");
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: order.originLocationId, action: "UPDATE", entity: "Order", entityId: order.id, after: { handedOver: selected.map((g) => g.tagCode) }, ip: req.headers.get("x-forwarded-for") }, tx);
    return { handedOver: selected.length, of: order.garments.length, order };
  });

  dispatchNotification({
    name: "order.handed_over",
    data: {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      organizationId: actor.organizationId,
      customerName: result.order.customer.name,
      customerMobile: result.order.customer.mobile,
      customerEmail: result.order.customer.email,
      itemCount: result.handedOver,
    },
  }).catch(() => {});

  return NextResponse.json({ handedOver: result.handedOver, of: result.of });
});
