import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Mail, Trash2, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace } from "@/lib/workspace-context";
import { assignableRoles, canManageMembers, roleLabel } from "@/lib/roles";
import {
  changeMemberRole,
  inviteMember,
  listMembersAndInvites,
  removeMember,
  revokeInvitation,
} from "@/lib/members.functions";

export const Route = createFileRoute("/_authenticated/members")({
  head: () => ({
    meta: [
      { title: "Members — SpendZen" },
      { name: "description", content: "Invite teammates or household members and manage their roles." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MembersPage,
});

function inviteLink(token: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/invite/${token}`;
}

function MembersPage() {
  const { currentAccount } = useWorkspace();
  const qc = useQueryClient();
  const list = useServerFn(listMembersAndInvites);
  const invite = useServerFn(inviteMember);
  const revoke = useServerFn(revokeInvitation);
  const changeRole = useServerFn(changeMemberRole);
  const remove = useServerFn(removeMember);

  const accountType = currentAccount?.account_type ?? "personal";
  const roles = assignableRoles(accountType);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(roles[0]);

  const queryKey = ["members", currentAccount?.id];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => list({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const refresh = () => qc.invalidateQueries({ queryKey });
  const onError = (e: any) => toast.error(e?.message ?? "Something went wrong");

  const inviteMut = useMutation({
    mutationFn: () => invite({ data: { account_id: currentAccount!.id, email, role: role as any } }),
    onSuccess: (inv) => {
      setEmail("");
      refresh();
      navigator.clipboard?.writeText(inviteLink(inv.token)).catch(() => {});
      toast.success("Invitation created — link copied to your clipboard");
    },
    onError,
  });
  const revokeMut = useMutation({
    mutationFn: (id: string) => revoke({ data: { account_id: currentAccount!.id, invitation_id: id } }),
    onSuccess: () => { refresh(); toast.success("Invitation revoked"); },
    onError,
  });
  const roleMut = useMutation({
    mutationFn: (v: { member_id: string; role: string }) =>
      changeRole({ data: { account_id: currentAccount!.id, member_id: v.member_id, role: v.role as any } }),
    onSuccess: () => { refresh(); toast.success("Role updated"); },
    onError,
  });
  const removeMut = useMutation({
    mutationFn: (member_id: string) => remove({ data: { account_id: currentAccount!.id, member_id } }),
    onSuccess: () => { refresh(); toast.success("Member removed"); },
    onError,
  });

  if (!currentAccount) return null;
  const manage = canManageMembers(data?.myRole);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold">
          {accountType === "business" ? "Team members" : "Household members"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Invite people to {currentAccount.name} and control what they can do.
        </p>
      </div>

      {manage && (
        <Card>
          <CardHeader><CardTitle>Invite someone</CardTitle></CardHeader>
          <CardContent>
            <form
              className="flex flex-col md:flex-row md:items-end gap-3"
              onSubmit={(e) => { e.preventDefault(); inviteMut.mutate(); }}
            >
              <div className="flex-1 space-y-1">
                <Label htmlFor="invite-email">Email address</Label>
                <Input
                  id="invite-email"
                  type="email"
                  required
                  placeholder="teammate@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1 md:w-56">
                <Label htmlFor="invite-role">Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger id="invite-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r} value={r}>{roleLabel(r)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={inviteMut.isPending}>
                <UserPlus className="h-4 w-4" /> Send invite
              </Button>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">
              Email delivery isn't connected yet, so we copy the invite link for you to share. It expires in 14 days.
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Members</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <ul className="divide-y">
              {(data?.members ?? []).map((m) => {
                const isSelf = m.user_id === data?.myUserId;
                const editable = manage && m.role !== "owner" && !isSelf;
                return (
                <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{m.display_name ?? m.email ?? "Member"}</div>
                    <div className="text-xs text-muted-foreground truncate">{m.email ?? "—"}</div>
                  </div>
                  {editable ? (
                    <Select
                      value={m.role}
                      onValueChange={(v) => roleMut.mutate({ member_id: m.id, role: v })}
                    >
                      <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {roles.map((r) => (
                          <SelectItem key={r} value={r}>{roleLabel(r)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="secondary">{roleLabel(m.role)}{isSelf ? " · you" : ""}</Badge>
                  )}
                  {editable && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${m.display_name ?? m.email ?? "member"}`}
                      onClick={() => removeMut.mutate(m.id)}
                      disabled={removeMut.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Pending invitations</CardTitle></CardHeader>
        <CardContent>
          {(data?.invites ?? []).length === 0 ? (
            <div className="py-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <Mail className="h-6 w-6" />
              </span>
              <div className="mt-3 font-medium">No pending invitations</div>
              <p className="text-sm text-muted-foreground">Everyone you invited has already joined.</p>
            </div>
          ) : (
            <ul className="divide-y">
              {(data?.invites ?? []).map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{i.email}</div>
                    <div className="text-xs text-muted-foreground">
                      {roleLabel(i.role)} · expires {new Date(i.expires_at).toLocaleDateString()}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(inviteLink(i.token));
                      toast.success("Invite link copied");
                    }}
                  >
                    <Copy className="h-4 w-4" /> Copy link
                  </Button>
                  {manage && (
                    <Button variant="ghost" size="sm" onClick={() => revokeMut.mutate(i.id)} disabled={revokeMut.isPending}>
                      Revoke
                    </Button>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
