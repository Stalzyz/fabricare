import type { DispatchResult, NotificationEvent } from "../types";
import { compileEmailHtml } from "../pure";

export async function sendEmailNotification(
  recipientEmail: string,
  event: NotificationEvent
): Promise<DispatchResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "Fabricare <orders@fabricare.app>";
  const { subject, html } = compileEmailHtml(event);

  if (apiKey && process.env.NODE_ENV === "production") {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipientEmail],
          subject,
          html,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          error: data.message || "Resend email delivery failed",
        };
      }

      return {
        success: true,
        providerMsgId: data.id,
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  // DEV / MOCK MODE: Log to console
  const mockId = `email_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  if (process.env.NODE_ENV !== "test") {
    console.log(`\n--- [MOCK EMAIL DISPATCH] to ${recipientEmail} ---`);
    console.log(`Subject: ${subject}`);
    console.log(`ID: ${mockId}\n---------------------------------------------\n`);
  }

  return {
    success: true,
    providerMsgId: mockId,
  };
}
