/**
 * Server-only email delivery for notifications.
 *
 * App email sending is wired here once the sender domain is verified and the
 * email templates are scaffolded. Until then this reports `email_not_configured`
 * so the in-app notification centre keeps working without failing sends.
 */

import { NOTIFICATION_TYPES, type NotificationType } from "./notifications";

export type EmailSendResult = { sent: boolean; reason?: string };

export const TEMPLATE_FOR_TYPE: Record<NotificationType, string> = {
  [NOTIFICATION_TYPES.renewalReminder]: "renewal-reminder",
  [NOTIFICATION_TYPES.priceIncrease]: "price-increase",
};

export async function sendNotificationEmail(
  to: string,
  notification: { id: string; type: NotificationType; title: string; body: string },
): Promise<EmailSendResult> {
  const template = TEMPLATE_FOR_TYPE[notification.type];
  try {
    const mod = (await import(
      /* @vite-ignore */ ["@", "lib", "email-templates", "send-email"].join("/")
    ).catch(() => null)) as any;
    if (!mod?.sendTemplateEmail) return { sent: false, reason: "email_not_configured" };
    return await mod.sendTemplateEmail(template, to, {
      templateData: { title: notification.title, body: notification.body },
      idempotencyKey: `${template}-${notification.id}`,
    });
  } catch (err) {
    console.error("Notification email failed:", err);
    return { sent: false, reason: "error" };
  }
}
