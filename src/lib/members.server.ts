/** Server-only helpers for workspace members and invitations. */

export const INVITE_EXPIRY_DAYS = 14;

export type MemberRow = {
  id: string;
  user_id: string;
  role: string;
  display_name: string | null;
  created_at: string;
  email: string | null;
};

export type InviteRow = {
  id: string;
  email: string;
  role: string;
  status: string;
  token: string;
  expires_at: string;
  created_at: string;
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

/** Resolves auth emails for a set of user ids using the service-role client. */
export async function resolveEmails(userIds: string[]): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>();
  if (userIds.length === 0) return out;
  const db = await admin();
  await Promise.all(
    userIds.map(async (id) => {
      try {
        const { data } = await db.auth.admin.getUserById(id);
        out.set(id, data?.user?.email ?? null);
      } catch {
        out.set(id, null);
      }
    }),
  );
  return out;
}

/** Looks up a pending invitation by token, bypassing RLS (the invitee is not a member yet). */
export async function findInviteByToken(token: string) {
  const db = await admin();
  const { data, error } = await db
    .from("account_invitations")
    .select("id, account_id, email, role, status, expires_at, account:accounts(id, name, account_type)")
    .eq("token", token)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Adds the invitee to the workspace and closes the invitation. */
export async function acceptInvite(params: {
  token: string;
  userId: string;
  userEmail: string | null;
  displayName: string | null;
}): Promise<{ account_id: string; account_name: string; role: string }> {
  const invite = await findInviteByToken(params.token);
  if (!invite) throw new Error("This invitation link is not valid.");
  if (invite.status !== "pending") throw new Error("This invitation has already been used or revoked.");
  if (new Date(invite.expires_at).getTime() < Date.now()) throw new Error("This invitation has expired.");
  if (!params.userEmail || params.userEmail.toLowerCase() !== String(invite.email).toLowerCase()) {
    throw new Error("This invitation was sent to a different email address.");
  }

  const db = await admin();
  const { data: existing } = await db
    .from("account_members")
    .select("id")
    .eq("account_id", invite.account_id)
    .eq("user_id", params.userId)
    .maybeSingle();

  if (!existing) {
    const { error: insErr } = await db.from("account_members").insert({
      account_id: invite.account_id,
      user_id: params.userId,
      role: invite.role,
      display_name: params.displayName,
    });
    if (insErr) {
      if (insErr.message?.includes("PLAN_LIMIT_SEATS")) {
        throw new Error("This workspace has reached its seat limit. Ask an admin to upgrade the plan.");
      }
      throw new Error(insErr.message);
    }
  }

  await db
    .from("account_invitations")
    .update({ status: "accepted", accepted_at: new Date().toISOString(), accepted_by: params.userId })
    .eq("id", invite.id);

  return {
    account_id: invite.account_id,
    account_name: invite.account?.name ?? "Workspace",
    role: invite.role,
  };
}
