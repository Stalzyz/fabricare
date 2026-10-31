import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { encodeTag } from "@/lib/orders/pure";
import { generateQrDataUrl } from "@/lib/printing/pure";

export const GET = route(async (req, actor, { params }) => {
  const order = await db.order.findFirst({
    where: {
      id: params.id,
      organizationId: actor.organizationId,
      deletedAt: null,
    },
    include: {
      customer: true,
      items: true,
      invoice: true,
      payments: true,
      garments: {
        include: { photos: true },
        orderBy: { tagCode: "asc" },
      },
    },
  });

  if (!order) throw new HttpError(404, "Order not found");
  assertLocationAccess(actor, "order.read", order.originLocationId);

  const [location, org] = await Promise.all([
    db.location.findUnique({
      where: { id: order.originLocationId },
      include: { settings: true },
    }),
    db.organization.findUnique({
      where: { id: actor.organizationId },
    }),
  ]);

  const setting = (k: string) => location?.settings.find((s) => s.key === k)?.value as any;

  // Generate QR for the order collection receipt
  const orderQrDataUrl = await generateQrDataUrl(order.orderNumber);

  // Generate QR for each individual garment tag
  const garmentsWithQr = await Promise.all(
    order.garments.map(async (g) => {
      const payload = encodeTag({
        o: order.id,
        g: g.id,
        l: g.originLocationId,
        t: g.tagCode,
      });
      const qrDataUrl = await generateQrDataUrl(payload);
      return {
        ...g,
        qrPayload: payload,
        qrDataUrl,
      };
    })
  );

  return NextResponse.json({
    order: {
      ...order,
      garments: garmentsWithQr,
    },
    organization: {
      id: org?.id,
      name: org?.name || "Fabricare Dry Cleaners",
    },
    location: {
      id: location?.id,
      code: location?.code,
      name: location?.name,
      address: location?.address,
      phones: location?.phones ?? [],
      gstNumber: setting("gst_number") || null,
      receiptHeader: setting("receipt_header") || null,
      receiptFooter: setting("receipt_footer") || null,
      invoicePrefix: setting("invoice_prefix") || null,
    },
    orderQrDataUrl,
  });
});
