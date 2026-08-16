/** Server-only receipt extraction via the Lovable AI Gateway. */

import { SUBSCRIPTION_CATEGORIES } from "./categories";
import {
  RECEIPT_BILLING_CYCLES,
  RECEIPT_STATUSES,
  RECEIPT_SYSTEM_PROMPT,
  extractEmailText,
  type ParsedReceipt,
} from "./receipt-parsing";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3.6-flash";

const nullableString = { type: ["string", "null"] } as const;

const EXTRACTION_TOOL = {
  type: "function",
  function: {
    name: "record_subscription",
    description: "Record the subscription details found in the receipt email.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        vendor: nullableString,
        cost_cents: { type: ["integer", "null"], minimum: 0 },
        currency: nullableString,
        billing_cycle: { type: ["string", "null"], enum: [...RECEIPT_BILLING_CYCLES, null] },
        category: { type: ["string", "null"], enum: [...SUBSCRIPTION_CATEGORIES, null] },
        next_renewal_date: nullableString,
        status: { type: ["string", "null"], enum: [...RECEIPT_STATUSES, null] },
        confidence: { type: "string", enum: ["high", "medium", "low"] },
        notes: nullableString,
      },
      required: ["vendor", "cost_cents", "currency", "billing_cycle", "category", "next_renewal_date", "status", "confidence", "notes"],
    },
  },
} as const;

function coerce<T extends readonly string[]>(value: unknown, allowed: T): T[number] | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T[number]) : null;
}

function normalize(raw: Record<string, unknown>): ParsedReceipt {
  const date = typeof raw['next_renewal_date'] === "string" ? raw['next_renewal_date'].slice(0, 10) : null;
  const cost = typeof raw['cost_cents'] === "number" ? Math.max(0, Math.round(raw['cost_cents'])) : null;
  return {
    vendor: typeof raw['vendor'] === "string" && raw['vendor'].trim() ? raw['vendor'].trim().slice(0, 120) : null,
    cost_cents: cost,
    currency: typeof raw['currency'] === "string" && raw['currency'].length === 3 ? raw['currency'].toUpperCase() : null,
    billing_cycle: coerce(raw['billing_cycle'], RECEIPT_BILLING_CYCLES),
    category: coerce(raw['category'], SUBSCRIPTION_CATEGORIES),
    next_renewal_date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    status: coerce(raw['status'], RECEIPT_STATUSES),
    confidence: coerce(raw['confidence'], ["high", "medium", "low"] as const) ?? "low",
    notes: typeof raw['notes'] === "string" && raw['notes'].trim() ? raw['notes'].trim().slice(0, 500) : null,
  };
}

/** Sends the cleaned email body to the AI gateway and returns normalized subscription fields. */
export async function extractReceiptFields(rawEmail: string): Promise<ParsedReceipt> {
  const body = extractEmailText(rawEmail);
  if (body.length < 20) throw new Error("That email is too short to read. Paste the full receipt.");

  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) throw new Error("AI parsing is not configured for this workspace.");

  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: RECEIPT_SYSTEM_PROMPT },
        { role: "user", content: `Today is ${new Date().toISOString().slice(0, 10)}.\n\nReceipt email:\n\n${body}` },
      ],
      tools: [EXTRACTION_TOOL],
      tool_choice: { type: "function", function: { name: "record_subscription" } },
    }),
  });

  if (res.status === 429) throw new Error("Too many parse requests right now. Try again in a minute.");
  if (res.status === 402) throw new Error("AI credits are exhausted. Add credits to keep using receipt parsing.");
  if (!res.ok) throw new Error("Could not read that receipt. Try again or enter the subscription manually.");

  const json = (await res.json()) as any;
  const args = json?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!args) throw new Error("No subscription details were found in that email.");

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(args);
  } catch {
    throw new Error("Could not read that receipt. Try again or enter the subscription manually.");
  }
  return normalize(parsed);
}
