import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ClipboardCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspace } from "@/lib/workspace-context";
import { formatDate, formatMoney, monthlyEquivalent } from "@/lib/format";
import { APPROVAL_STATUS_LABELS, type ApprovalRequestRow } from "@/lib/approvals";
import {
  cancelApprovalRequest,
  decideApprovalRequest,
  getApprovalOverview,
  setApprovalThreshold,
} from "@/lib/approvals.functions";

export const Route = createFileRoute("/_authenticated/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals — SpendZen" },
      { name: "description", content: "Review and decide requests to add new subscriptions to your workspace." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ApprovalsPage,
});

const QUERY_KEY = "approvals";

function ApprovalsPage() {
  const { currentAccount } = useWorkspace();
  const load = useServerFn(getApprovalOverview);
  const decide = useServerFn(decideApprovalRequest);
  const cancel = useServerFn(cancelApprovalRequest);
  const saveThreshold = useServerFn(setApprovalThreshold);
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [threshold, setThreshold] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: [QUERY_KEY, currentAccount?.id],
    queryFn: () => load({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: [QUERY_KEY, currentAccount?.id] });
    qc.invalidateQueries({ queryKey: ["subscriptions", currentAccount?.id] });
    qc.invalidateQueries({ queryKey: ["notifications", currentAccount?.id] });
  };

  const decideMut = useMutation({
    mutationFn: (vars: { id: string; decision: "approved" | "declined" }) =>
      decide({
        data: {
          account_id: currentAccount!.id,
          request_id: vars.id,
          decision: vars.decision,
          note: notes[vars.id]?.trim() || undefined,
        },
      }),
    onSuccess: (_res, vars) => {
      toast.success(vars.decision === "approved" ? "Request approved and added" : "Request declined");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => cancel({ data: { account_id: currentAccount!.id, request_id: id } }),
    onSuccess: () => {
      toast.success("Request cancelled");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const thresholdMut = useMutation({
    mutationFn: () =>
      saveThreshold({
        data: {
          account_id: currentAccount!.id,
          threshold_cents: Math.max(0, Math.round(parseFloat(threshold || "0") * 100)),
        },
      }),
    onSuccess: () => {
      toast.success("Approval threshold updated");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const requests = (data?.requests ?? []) as ApprovalRequestRow[];
  const pending = useMemo(() => requests.filter((r) => r.status === "pending"), [requests]);
  const history = useMemo(() => requests.filter((r) => r.status !== "pending"), [requests]);

  if (!currentAccount) return null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold">Approvals</h1>
        <p className="text-sm text-muted-foreground">
          New subscriptions requested by the team in {currentAccount.name}, waiting on a decision.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : !data?.context.enabled ? (
        <Card>
          <CardHeader>
            <CardTitle>Approvals are a Business feature</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {data?.context.accountType === "personal"
              ? "Approval workflows apply to business workspaces. Switch to a business workspace to use them."
              : "Upgrade this workspace to the Business plan to route new subscriptions through an approval queue."}
          </CardContent>
        </Card>
      ) : (
        <>
          {data.context.canConfigure && (
            <Card>
              <CardHeader>
                <CardTitle>Approval threshold</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-end gap-3">
                <div className="grid gap-1">
                  <Label htmlFor="threshold">Monthly spend needing approval (USD)</Label>
                  <Input
                    id="threshold"
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-48"
                    placeholder={(data.context.thresholdCents / 100).toString()}
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                  />
                </div>
                <Button onClick={() => thresholdMut.mutate()} disabled={thresholdMut.isPending || threshold === ""}>
                  Save
                </Button>
                <p className="text-xs text-muted-foreground basis-full">
                  Currently {formatMoney(data.context.thresholdCents)} — anything at or above this monthly equivalent
                  needs approval. Set 0 to review every new subscription.
                </p>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="pending">
            <TabsList>
              <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
              <TabsTrigger value="history">History ({history.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-3 pt-4">
              {pending.length === 0 ? (
                <EmptyState label="Nothing waiting on you" hint="Requests to add new subscriptions will appear here." />
              ) : (
                pending.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="pt-6 space-y-3">
                      <RequestSummary request={r} />
                      {data.context.canApprove ? (
                        <div className="space-y-2">
                          <Textarea
                            rows={2}
                            placeholder="Add a note (optional)"
                            value={notes[r.id] ?? ""}
                            onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                          />
                          <div className="flex gap-2">
                            <Button
                              onClick={() => decideMut.mutate({ id: r.id, decision: "approved" })}
                              disabled={decideMut.isPending}
                            >
                              <CheckCircle2 className="h-4 w-4" /> Approve
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => decideMut.mutate({ id: r.id, decision: "declined" })}
                              disabled={decideMut.isPending}
                            >
                              <XCircle className="h-4 w-4" /> Decline
                            </Button>
                          </div>
                        </div>
                      ) : (
                        r.requested_by === data.myUserId && (
                          <Button variant="outline" onClick={() => cancelMut.mutate(r.id)} disabled={cancelMut.isPending}>
                            Cancel request
                          </Button>
                        )
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-3 pt-4">
              {history.length === 0 ? (
                <EmptyState label="No decisions yet" hint="Approved and declined requests are kept here." />
              ) : (
                history.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="pt-6 space-y-2">
                      <RequestSummary request={r} />
                      <p className="text-xs text-muted-foreground">
                        {APPROVAL_STATUS_LABELS[r.status]}
                        {r.decider_name ? ` by ${r.decider_name}` : ""}
                        {r.decided_at ? ` on ${formatDate(r.decided_at)}` : ""}
                        {r.decision_note ? ` — “${r.decision_note}”` : ""}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function RequestSummary({ request }: { request: ApprovalRequestRow }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{request.vendor}</span>
        <Badge variant={request.status === "approved" ? "default" : request.status === "pending" ? "secondary" : "outline"}>
          {APPROVAL_STATUS_LABELS[request.status]}
        </Badge>
        <span className="ml-auto text-xs text-muted-foreground">{formatDate(request.created_at)}</span>
      </div>
      <p className="text-sm text-muted-foreground">
        {formatMoney(request.cost_cents, request.currency)} {request.billing_cycle} ·{" "}
        {formatMoney(monthlyEquivalent(request.cost_cents, request.billing_cycle), request.currency)}/mo ·{" "}
        {request.category}
        {request.next_renewal_date ? ` · renews ${formatDate(request.next_renewal_date)}` : ""}
      </p>
      <p className="text-xs text-muted-foreground">Requested by {request.requester_name ?? "a team member"}</p>
      {request.notes && <p className="text-sm">{request.notes}</p>}
    </div>
  );
}

function EmptyState({ label, hint }: { label: string; hint: string }) {
  return (
    <div className="py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <ClipboardCheck className="h-6 w-6" />
      </span>
      <div className="mt-3 font-medium">{label}</div>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
