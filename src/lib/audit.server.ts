/** Server-only helpers for the workspace audit log. */

export const AUDIT_PAGE_SIZE = 100;

export type AuditEntry = {
  id: string;
  action: string;
  entity: string | null;
  entity_id: string | null;
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
  actor_user_id: string | null;
  actor_name: string | null;
};

/** Writes an audit row as the acting user. Never throws — auditing must not break the action. */
export async function recordAudit(
  supabase: any,
  entry: {
    account_id: string;
    actor_user_id: string;
    action: string;
    entity?: string | null;
    entity_id?: string | null;
    metadata?: Record<string, string | number | boolean | null>;
  },
): Promise<void> {
  try {
    await supabase.from("audit_log").insert({
      account_id: entry.account_id,
      actor_user_id: entry.actor_user_id,
      action: entry.action,
      entity: entry.entity ?? null,
      entity_id: entry.entity_id ?? null,
      metadata: entry.metadata ?? {},
    });
  } catch (err) {
    console.error("Failed to record audit entry:", err);
  }
}

/** Reads audit entries for an account, resolving actor display names from membership rows. */
export async function listAudit(
  supabase: any,
  accountId: string,
  limit = AUDIT_PAGE_SIZE,
): Promise<AuditEntry[]> {
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, action, entity, entity_id, metadata, created_at, actor_user_id")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Omit<AuditEntry, "actor_name">[];
  const { data: members } = await supabase
    .from("account_members")
    .select("user_id, display_name")
    .eq("account_id", accountId);
  const names = new Map<string, string | null>(
    ((members ?? []) as { user_id: string; display_name: string | null }[]).map((m) => [m.user_id, m.display_name]),
  );

  return rows.map((r) => ({ ...r, actor_name: r.actor_user_id ? (names.get(r.actor_user_id) ?? null) : null }));
}
