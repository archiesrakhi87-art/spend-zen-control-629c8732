/** Server-only helpers for the payments webhook delivery log. */

const TABLE = "payments_webhook_events";
export const WEBHOOK_LOG_LIMIT = 25;
/** Roles allowed to inspect webhook deliveries. */
export const WEBHOOK_VIEWER_ROLES = ["owner", "admin", "finance_manager", "household_manager"] as const;

export type WebhookLogEntry = {
  id: string;
  event_id: string | null;
  event_type: string | null;
  livemode: boolean | null;
  signature_preview: string | null;
  signature_valid: boolean;
  status: string;
  error_message: string | null;
  received_at: string;
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

/** Truncates the signature header so the log is readable but not fully echoed. */
function previewSignature(header: string | null): string | null {
  if (!header) return null;
  // Paddle-Signature: ts=<timestamp>,h1=<hex>
  if (header.includes("h1=")) {
    const parts = Object.fromEntries(
      header.split(",").map((p) => {
        const i = p.indexOf("=");
        return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
      }),
    ) as Record<string, string>;
    const ts = parts["ts"] ?? "?";
    const h1 = parts["h1"] ?? "";
    return `ts=${ts}, h1=${h1.slice(0, 12)}…${h1.slice(-6)}`;
  }
  // Stripe-Signature: t=<timestamp>,v1=<hex>
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  ) as Record<string, string>;
  const t = parts["t"] ?? "?";
  const v1 = parts["v1"] ?? "";
  return `t=${t}, v1=${v1.slice(0, 12)}…${v1.slice(-6)}`;
}

/** Records a webhook delivery. Never throws — logging must not break the endpoint. */
export async function recordWebhookDelivery(entry: {
  event_id?: string | null;
  event_type?: string | null;
  livemode?: boolean | null;
  signature_header?: string | null;
  signature_valid: boolean;
  status: "processed" | "rejected" | "failed";
  error_message?: string | null;
  account_id?: string | null;
}): Promise<void> {
  try {
    const db = await admin();
    await db.from(TABLE).insert({
      event_id: entry.event_id ?? null,
      event_type: entry.event_type ?? null,
      livemode: entry.livemode ?? null,
      signature_header: entry.signature_header ?? null,
      signature_valid: entry.signature_valid,
      status: entry.status,
      error_message: entry.error_message ?? null,
      account_id: entry.account_id ?? null,
    });
  } catch (err) {
    console.error("Failed to record webhook delivery:", err);
  }
}

/** Returns the most recent deliveries for an admin of the given workspace. */
export async function listWebhookDeliveries(
  supabase: any,
  userId: string,
  accountId: string,
): Promise<{ authorized: boolean; entries: WebhookLogEntry[] }> {
  const { data: membership } = await supabase
    .from("account_members")
    .select("role")
    .eq("account_id", accountId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership || !(WEBHOOK_VIEWER_ROLES as readonly string[]).includes(membership.role)) {
    return { authorized: false, entries: [] };
  }

  const db = await admin();
  const { data, error } = await db
    .from(TABLE)
    .select("id, event_id, event_type, livemode, signature_header, signature_valid, status, error_message, received_at")
    .order("received_at", { ascending: false })
    .limit(WEBHOOK_LOG_LIMIT);
  if (error) throw new Error(error.message);

  const entries: WebhookLogEntry[] = (data ?? []).map((row: any) => ({
    id: row.id,
    event_id: row.event_id,
    event_type: row.event_type,
    livemode: row.livemode,
    signature_preview: previewSignature(row.signature_header),
    signature_valid: row.signature_valid,
    status: row.status,
    error_message: row.error_message,
    received_at: row.received_at,
  }));
  return { authorized: true, entries };
}
