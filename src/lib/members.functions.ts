import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { acceptInvite, findInviteByToken, resolveEmails } from "./members.server";
import { recordAudit } from "./audit.server";
import { APP_ROLES, MEMBER_ADMIN_ROLES } from "./roles";

const roleEnum = z.enum(APP_ROLES);
const accountInput = z.object({ account_id: z.string().uuid() });

async function requireRole(supabase: any, accountId: string, userId: string, roles: readonly string[]) {
  const { data } = await supabase
    .from("account_members")
    .select("role")
    .eq("account_id", accountId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) throw new Error("Not a member of this workspace");
  if (!roles.includes(data.role)) throw new Error("You don't have permission to manage members");
  return data.role as string;
}

export const listMembersAndInvites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput)
  .handler(async ({ data, context }) => {
    const { data: membership } = await context.supabase
      .from("account_members")
      .select("role")
      .eq("account_id", data.account_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!membership) throw new Error("Not a member of this workspace");

    const { data: members, error } = await context.supabase
      .from("account_members")
      .select("id, user_id, role, display_name, created_at")
      .eq("account_id", data.account_id)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);

    const emails = await resolveEmails((members ?? []).map((m) => m.user_id));

    const { data: invites } = await (context.supabase as any)
      .from("account_invitations")
      .select("id, email, role, status, token, expires_at, created_at")
      .eq("account_id", data.account_id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    return {
      myRole: membership.role as string,
      myUserId: context.userId,
      members: (members ?? []).map((m) => ({ ...m, email: emails.get(m.user_id) ?? null })),
      invites: (invites ?? []) as {
        id: string;
        email: string;
        role: string;
        status: string;
        token: string;
        expires_at: string;
        created_at: string;
      }[],
    };
  });

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ email: z.string().trim().email().max(200), role: roleEnum }))
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, data.account_id, context.userId, MEMBER_ADMIN_ROLES);
    if (data.role === "owner") throw new Error("Ownership can't be granted through an invitation");

    const email = data.email.toLowerCase();
    const { data: invite, error } = await (context.supabase as any)
      .from("account_invitations")
      .insert({ account_id: data.account_id, email, role: data.role, invited_by: context.userId })
      .select("id, email, role, token, expires_at")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("That email already has a pending invitation.");
      throw new Error(error.message);
    }

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: "member.invited",
      entity: "invitation",
      entity_id: invite.id,
      metadata: { email, role: data.role },
    });

    return invite as { id: string; email: string; role: string; token: string; expires_at: string };
  });

export const revokeInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ invitation_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, data.account_id, context.userId, MEMBER_ADMIN_ROLES);
    const { error } = await (context.supabase as any)
      .from("account_invitations")
      .update({ status: "revoked" })
      .eq("id", data.invitation_id)
      .eq("account_id", data.account_id);
    if (error) throw new Error(error.message);

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: "member.invite_revoked",
      entity: "invitation",
      entity_id: data.invitation_id,
    });
    return { ok: true };
  });

export const changeMemberRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ member_id: z.string().uuid(), role: roleEnum }))
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, data.account_id, context.userId, MEMBER_ADMIN_ROLES);

    const { data: target } = await context.supabase
      .from("account_members")
      .select("id, user_id, role")
      .eq("id", data.member_id)
      .eq("account_id", data.account_id)
      .maybeSingle();
    if (!target) throw new Error("Member not found");
    if (target.role === "owner") throw new Error("The workspace owner's role can't be changed");
    if (data.role === "owner") throw new Error("Ownership transfer isn't supported yet");

    const { error } = await context.supabase
      .from("account_members")
      .update({ role: data.role })
      .eq("id", data.member_id);
    if (error) throw new Error(error.message);

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: "member.role_changed",
      entity: "member",
      entity_id: data.member_id,
      metadata: { from: target.role, to: data.role },
    });
    return { ok: true };
  });

export const removeMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ member_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, data.account_id, context.userId, MEMBER_ADMIN_ROLES);

    const { data: target } = await context.supabase
      .from("account_members")
      .select("id, user_id, role")
      .eq("id", data.member_id)
      .eq("account_id", data.account_id)
      .maybeSingle();
    if (!target) throw new Error("Member not found");
    if (target.role === "owner") throw new Error("The workspace owner can't be removed");
    if (target.user_id === context.userId) throw new Error("You can't remove yourself");

    const { error } = await context.supabase.from("account_members").delete().eq("id", data.member_id);
    if (error) throw new Error(error.message);

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: "member.removed",
      entity: "member",
      entity_id: data.member_id,
      metadata: { role: target.role },
    });
    return { ok: true };
  });

export const getInvitationPreview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ token: z.string().min(10).max(200) }))
  .handler(async ({ data, context }) => {
    const invite = await findInviteByToken(data.token);
    if (!invite) return { valid: false as const, reason: "This invitation link is not valid." };
    if (invite.status !== "pending") return { valid: false as const, reason: "This invitation has already been used or revoked." };
    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return { valid: false as const, reason: "This invitation has expired." };
    }
    const myEmail = (context.claims as { email?: string }).email ?? null;
    return {
      valid: true as const,
      account_name: invite.account?.name ?? "Workspace",
      role: invite.role as string,
      email: invite.email as string,
      email_matches: !!myEmail && myEmail.toLowerCase() === String(invite.email).toLowerCase(),
    };
  });

export const acceptInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ token: z.string().min(10).max(200) }))
  .handler(async ({ data, context }) => {
    const claims = context.claims as { email?: string; user_metadata?: { full_name?: string } };
    const result = await acceptInvite({
      token: data.token,
      userId: context.userId,
      userEmail: claims.email ?? null,
      displayName: claims.user_metadata?.full_name ?? claims.email?.split("@")[0] ?? null,
    });
    await recordAudit(context.supabase, {
      account_id: result.account_id,
      actor_user_id: context.userId,
      action: "member.joined",
      entity: "member",
      metadata: { role: result.role },
    });
    return result;
  });
