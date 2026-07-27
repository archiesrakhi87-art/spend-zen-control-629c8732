import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, TrendingUp, CalendarClock, Wallet, PiggyBank, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/lib/workspace-context";
import { listSubscriptions } from "@/lib/subscriptions.functions";
import { formatMoney, monthlyEquivalent, annualEquivalent, daysUntil, formatDate } from "@/lib/format";
import { SubscriptionDialog } from "@/components/app/SubscriptionDialog";
import { DEFAULT_UNUSED_DAYS } from "@/lib/settings.functions";

function daysSince(iso: string | null | undefined): number | null {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SubSense" },
      { name: "description", content: "Your subscription spend at a glance." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { currentAccount } = useWorkspace();
  const fetch = useServerFn(listSubscriptions);
  const [addOpen, setAddOpen] = useState(false);
  const qc = useQueryClient();

  const { data: subs, isLoading } = useQuery({
    queryKey: ["subscriptions", currentAccount?.id],
    queryFn: () => fetch({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  if (!currentAccount) return null;

  const active = (subs ?? []).filter((s: any) => s.status === "active" || s.status === "trial");
  const monthly = active.reduce((sum: number, s: any) => sum + monthlyEquivalent(s.cost_cents, s.billing_cycle), 0);
  const annual = active.reduce((sum: number, s: any) => sum + annualEquivalent(s.cost_cents, s.billing_cycle), 0);
  const upcoming = active
    .filter((s: any) => s.next_renewal_date && (daysUntil(s.next_renewal_date) ?? 999) <= 30 && (daysUntil(s.next_renewal_date) ?? -1) >= 0)
    .sort((a: any, b: any) => (daysUntil(a.next_renewal_date)! - daysUntil(b.next_renewal_date)!));

  // simple duplicate/paused-based savings estimate
  const paused = (subs ?? []).filter((s: any) => s.status === "paused");
  const dupMap: Record<string, any[]> = {};
  active.forEach((s: any) => {
    const k = s.vendor.trim().toLowerCase();
    (dupMap[k] ||= []).push(s);
  });
  const duplicates = Object.values(dupMap).filter((g) => g.length > 1);
  const unusedSubs = active.filter((s: any) => {
    const d = daysSince(s.last_used_at);
    return d === null || d >= DEFAULT_UNUSED_DAYS;
  });
  const potentialSavings =
    paused.reduce((s: number, x: any) => s + monthlyEquivalent(x.cost_cents, x.billing_cycle), 0) +
    duplicates.reduce(
      (s: number, g: any[]) => s + g.slice(1).reduce((ss, x) => ss + monthlyEquivalent(x.cost_cents, x.billing_cycle), 0),
      0,
    ) +
    unusedSubs.reduce((s: number, x: any) => s + monthlyEquivalent(x.cost_cents, x.billing_cycle), 0);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{currentAccount.name}</h1>
          <p className="text-sm text-muted-foreground">
            {currentAccount.account_type === "business" ? "Business workspace" : "Personal workspace"} · Free plan
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add subscription
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={<Wallet className="h-4 w-4" />} label="Monthly spend" value={formatMoney(monthly)} loading={isLoading} />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Annualized" value={formatMoney(annual)} loading={isLoading} />
        <StatCard icon={<CalendarClock className="h-4 w-4" />} label="Renewals ≤ 30d" value={String(upcoming.length)} loading={isLoading} />
        <StatCard icon={<PiggyBank className="h-4 w-4" />} label="Potential savings/mo" value={formatMoney(potentialSavings)} loading={isLoading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Upcoming renewals</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : upcoming.length === 0 ? (
              <EmptyRenewals onAdd={() => setAddOpen(true)} hasAny={(subs ?? []).length > 0} />
            ) : (
              <ul className="divide-y divide-border">
                {upcoming.slice(0, 6).map((s: any) => {
                  const d = daysUntil(s.next_renewal_date);
                  return (
                    <li key={s.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium">{s.vendor}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(s.next_renewal_date)} · {s.category}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatMoney(s.cost_cents)}</div>
                        <Badge variant={d! <= 3 ? "destructive" : "secondary"} className="mt-1">
                          in {d} day{d === 1 ? "" : "s"}
                        </Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Savings signals</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-3">
            <SignalRow label={`Unused ≥ ${DEFAULT_UNUSED_DAYS}d`} value={unusedSubs.length} />
            <SignalRow label="Duplicate vendors" value={duplicates.length} />
            <SignalRow label="Paused subscriptions" value={paused.length} />
            <SignalRow label="Trials active" value={active.filter((s: any) => s.status === "trial").length} />
            <p className="text-xs text-muted-foreground pt-2 border-t">
              Potential savings estimate includes paused, duplicate, and unused subscriptions. Mark items as used in the Subscriptions tab to keep this accurate.
            </p>
          </CardContent>
        </Card>
      </div>

      {unusedSubs.length > 0 && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-destructive" />
              Possibly unused subscriptions
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p className="text-muted-foreground">
              No activity in the last {DEFAULT_UNUSED_DAYS} days. Consider cancelling — or open Subscriptions and mark them used to dismiss.
            </p>
            <ul className="divide-y divide-border">
              {unusedSubs.slice(0, 5).map((s: any) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <span className="font-medium">{s.vendor}</span>
                  <span className="text-muted-foreground">{formatMoney(monthlyEquivalent(s.cost_cents, s.billing_cycle))}/mo</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <SubscriptionDialog
        open={addOpen}
        onOpenChange={(o) => {
          setAddOpen(o);
          if (!o) qc.invalidateQueries({ queryKey: ["subscriptions", currentAccount.id] });
        }}
        accountId={currentAccount.id}
      />
    </div>
  );
}

function StatCard({ icon, label, value, loading }: { icon: React.ReactNode; label: string; value: string; loading?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide">
          {icon} {label}
        </div>
        <div className="mt-2 text-2xl font-semibold">{loading ? <Skeleton className="h-7 w-24" /> : value}</div>
      </CardContent>
    </Card>
  );
}

function SignalRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <Badge variant={value > 0 ? "default" : "secondary"}>{value}</Badge>
    </div>
  );
}

function EmptyRenewals({ onAdd, hasAny }: { onAdd: () => void; hasAny: boolean }) {
  return (
    <div className="py-10 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary mb-3">
        <CalendarClock className="h-6 w-6" />
      </div>
      <div className="font-medium">{hasAny ? "No renewals in the next 30 days" : "Add your first subscription"}</div>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
        {hasAny ? "Enjoy the quiet — we'll surface renewals as they approach." : "Start with something you know is billing you soon."}
      </p>
      {!hasAny && (
        <Button onClick={onAdd} className="mt-4">
          <Plus className="h-4 w-4" /> Add subscription
        </Button>
      )}
    </div>
  );
}