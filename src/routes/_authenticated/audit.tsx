import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWorkspace } from "@/lib/workspace-context";
import { listAuditLog } from "@/lib/audit.functions";
import { AUDIT_ACTION_LABELS, AUDIT_CATEGORIES, auditActionCategory } from "@/lib/audit-actions";

export const Route = createFileRoute("/_authenticated/audit")({
  head: () => ({
    meta: [
      { title: "Audit log — SpendZen" },
      { name: "description", content: "Every role, billing and membership change with actor and timestamp." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuditPage,
});

function AuditPage() {
  const { currentAccount } = useWorkspace();
  const load = useServerFn(listAuditLog);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState<string>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["audit", currentAccount?.id],
    queryFn: () => load({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const entries = useMemo(() => {
    const prefix = AUDIT_CATEGORIES.find((c) => c.value === category)?.prefix ?? "";
    const all = (data?.entries ?? []).filter((e) => (prefix ? e.action.startsWith(prefix) : true));
    const q = filter.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (e) =>
        e.action.toLowerCase().includes(q) ||
        (e.actor_name ?? "").toLowerCase().includes(q) ||
        JSON.stringify(e.metadata).toLowerCase().includes(q),
    );
  }, [data, filter, category]);

  if (!currentAccount) return null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold">Audit log</h1>
        <p className="text-sm text-muted-foreground">
          Membership, role and billing changes in {currentAccount.name}, with who did what and when.
        </p>
      </div>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle>Activity</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="Filter by action, person or detail"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AUDIT_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : data && !data.authorized ? (
            <p className="text-sm text-muted-foreground">Only owners, admins and finance managers can view the audit log.</p>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <History className="h-6 w-6" />
              </span>
              <div className="mt-3 font-medium">Nothing recorded yet</div>
              <p className="text-sm text-muted-foreground">Membership and billing changes will show up here.</p>
            </div>
          ) : (
            <ul className="divide-y">
              {entries.map((e) => (
                <li key={e.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{auditActionCategory(e.action)}</Badge>
                    <Badge variant="secondary">{AUDIT_ACTION_LABELS[e.action] ?? e.action}</Badge>
                    <span className="text-sm">{e.actor_name ?? "Someone"}</span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>
                  {Object.keys(e.metadata ?? {}).length > 0 && (
                    <div className="text-xs text-muted-foreground break-all">
                      {Object.entries(e.metadata).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
