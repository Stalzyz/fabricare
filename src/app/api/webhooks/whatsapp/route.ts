import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Meta WhatsApp Webhook Verification
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || "fabricare_webhook_secret";

  if (mode === "subscribe" && token === expectedToken) {
    return new Response(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// Meta WhatsApp Delivery & Read Status Receipts
export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Check for message status updates (sent, delivered, read, failed)
    const entry = body.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const statuses = value?.statuses;

    if (statuses && Array.isArray(statuses)) {
      for (const s of statuses) {
        const msgId = s.id;
        const statusStr = s.status?.toUpperCase(); // DELIVERED, READ, FAILED
        const timestamp = s.timestamp ? new Date(Number(s.timestamp) * 1000) : new Date();

        if (statusStr === "DELIVERED") {
          await db.notificationLog.updateMany({
            where: { providerMsgId: msgId },
            data: { status: "DELIVERED", deliveredAt: timestamp },
          });
        } else if (statusStr === "READ") {
          await db.notificationLog.updateMany({
            where: { providerMsgId: msgId },
            data: { status: "READ", readAt: timestamp },
          });
        } else if (statusStr === "FAILED") {
          const err = s.errors?.[0]?.message || "Delivery failed";
          await db.notificationLog.updateMany({
            where: { providerMsgId: msgId },
            data: { status: "FAILED", errorMessage: err },
          });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("[WhatsApp Webhook Error]", e);
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}
