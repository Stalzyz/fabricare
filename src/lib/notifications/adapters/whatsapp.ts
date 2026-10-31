import type { DispatchResult, NotificationEvent } from "../types";
import { compileWhatsAppTemplatePayload, compileWhatsAppText } from "../pure";

export async function sendWhatsAppNotification(
  recipientPhone: string,
  event: NotificationEvent
): Promise<DispatchResult> {
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  // Clean phone number (strip whitespace, ensure starts with digits or +)
  const phone = recipientPhone.replace(/\D/g, "");

  // If live credentials exist and we are in production
  if (token && phoneNumberId && process.env.NODE_ENV === "production") {
    try {
      const template = compileWhatsAppTemplatePayload(event);
      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone,
          type: "template",
          template: {
            name: template.templateName,
            language: { code: "en_US" },
            components: [
              {
                type: "body",
                parameters: template.parameters,
              },
            ],
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          error: data.error?.message || "WhatsApp Meta API request failed",
        };
      }

      return {
        success: true,
        providerMsgId: data.messages?.[0]?.id,
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  // DEV / MOCK MODE: Log formatted WhatsApp text and return a simulated Meta wamid
  const messageBody = compileWhatsAppText(event);
  const mockId = `wamid.HBgM${Date.now()}A${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

  if (process.env.NODE_ENV !== "test") {
    console.log(`\n--- [MOCK WHATSAPP DISPATCH] to ${recipientPhone} ---`);
    console.log(messageBody);
    console.log(`ID: ${mockId}\n------------------------------------------------\n`);
  }

  return {
    success: true,
    providerMsgId: mockId,
  };
}
