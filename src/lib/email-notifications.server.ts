/** Server-only email delivery for notification alerts. */

import { EmailAPIError } from "@lovable.dev/email-js";
import { sendTemplateEmail } from "./email-templates/send-email";
import { NOTIFICATION_TYPES, type NotificationType } from "./notifications";

export type EmailSendResult = { sent: boolean; reason?: string };

/** Registered template name for each notification type. */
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
    const result = await sendTemplateEmail(template, to, {
      templateData: { title: notification.title, body: notification.body },
      idempotencyKey: `${template}-${notification.id}`,
    });
    return result.sent ? { sent: true } : { sent: false, reason: result.reason };
  } catch (err) {
    if (err instanceof EmailAPIError) {
      console.error(`Notification email failed [${err.code}]`);
      return { sent: false, reason: err.code ?? "error" };
    }
    console.error("Notification email failed:", err);
    return { sent: false, reason: "error" };
  }
}
