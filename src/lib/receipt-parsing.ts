/** Shared (client-safe) types and helpers for email receipt parsing. */

import { SUBSCRIPTION_CATEGORIES } from "./categories";

export const MAX_RECEIPT_CHARS = 20000;

export const RECEIPT_BILLING_CYCLES = ["monthly", "yearly", "quarterly", "weekly", "custom"] as const;
export const RECEIPT_STATUSES = ["active", "trial", "paused", "cancelled"] as const;

export type ParsedReceipt = {
  vendor: string | null;
  cost_cents: number | null;
  currency: string | null;
  billing_cycle: (typeof RECEIPT_BILLING_CYCLES)[number] | null;
  category: string | null;
  next_renewal_date: string | null;
  status: (typeof RECEIPT_STATUSES)[number] | null;
  confidence: "high" | "medium" | "low";
  notes: string | null;
};

export const RECEIPT_SYSTEM_PROMPT = [
  "You extract subscription details from a single billing receipt or invoice email.",
  "Return only what the email actually states or clearly implies; use null for anything unknown.",
  "cost_cents is the recurring charge amount in minor units (e.g. $15.99 -> 1599), excluding one-off fees.",
  "next_renewal_date must be ISO YYYY-MM-DD. If the email gives a billing period end or 'next charge' date, use it.",
  `category must be one of: ${SUBSCRIPTION_CATEGORIES.join(", ")}.`,
  "Set confidence to low when the email is not a subscription receipt.",
].join(" ");

/** Extracts readable body text from a pasted .eml / raw MIME message. */
export function extractEmailText(raw: string): string {
  let text = raw.replace(/\r\n/g, "\n");

  // Drop MIME headers when a header block is present.
  const headerEnd = text.indexOf("\n\n");
  if (headerEnd > 0 && /^[A-Za-z-]+:\s/.test(text)) {
    const headers = text.slice(0, headerEnd);
    const subject = /^Subject:\s*(.+)$/im.exec(headers)?.[1] ?? "";
    const from = /^From:\s*(.+)$/im.exec(headers)?.[1] ?? "";
    const date = /^Date:\s*(.+)$/im.exec(headers)?.[1] ?? "";
    text = [
      from && `From: ${from}`,
      subject && `Subject: ${subject}`,
      date && `Date: ${date}`,
      "",
      text.slice(headerEnd + 2),
    ]
      .filter(Boolean)
      .join("\n");
  }

  // Decode quoted-printable soft breaks and escapes.
  if (/=\n|=[0-9A-F]{2}/.test(text)) {
    text = text
      .replace(/=\n/g, "")
      .replace(/=([0-9A-F]{2})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  // Strip HTML markup if the body is HTML.
  if (/<\/?(html|body|table|div|p)\b/i.test(text)) {
    text = text
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"');
  }

  return text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_RECEIPT_CHARS);
}
