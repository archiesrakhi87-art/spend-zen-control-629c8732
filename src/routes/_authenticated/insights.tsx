import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { AlertTriangle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/lib/workspace-context";
import { listSubscriptions } from "@/lib/subscriptions.functions";
import { formatMoney, monthlyEquivalent } from "@/lib/format";

const COLORS = [
  "hsl(220 90% 56%)",
  "hsl(160 70% 45%)",
  "hsl(45 95% 55%)",
  "hsl(270 70% 60%)",
  "hsl(0 75% 60%)",
  "hsl(200 80% 55%)",
  "hsl(140 60% 50%)",
  "hsl(30 90% 55%)",
];

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [
      { title: "Insights — SubSense" },
      { name: "description", content: "See where subscription money goes." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Insights,
});

function Insights() {
  const { currentAccount } = useWorkspace();
  const fetch = useServerFn(listSubscriptions);
  const { data: subs, isLoading } = useQuery({
    queryKey: ["subscriptions", currentAccount?.id],
    queryFn: () => fetch({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const active = (subs ?? []).filter((s: any) => s.status === "active" || s.status === "trial");

  const byCategory = useMemo(() => {
    const m: Record<string, number> = {};
    active.forEach((s: any) => {
      m[s.category] = (m[s.category] ?? 0) + monthlyEquivalent(s.cost_cents, s.billing_cycle);
    });
    return Object.entries(m)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
  }, [active]);

  const dupMap: Record<string, any[]> = {};
  active.forEach((s: any) => {
    const k = s.vendor.trim().toLowerCase();
    (dupMap[k] ||= []).push(s);
  });
  const duplicates = Object.values(dupMap).filter((g) => g.length > 1);

  if (!currentAccount) return null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-semibold">Insights</h1>
        <p className="text-sm text-muted-foreground">Where your subscription spend goes.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : active.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">Add subscriptions to see insights.</CardContent></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Spend by category (monthly)</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                      {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: any) => formatMoney(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
                {byCategory.map((c, i) => (
                  <li key={c.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-muted-foreground">{formatMoney(c.value)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Top vendors by monthly cost</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={active.map((s: any) => ({ vendor: s.vendor, monthly: Math.round(monthlyEquivalent(s.cost_cents, s.billing_cycle)) })).sort((a: any, b: any) => b.monthly - a.monthly).slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="vendor" fontSize={12} />
                    <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 100)}`} />
                    <Tooltip formatter={(v: any) => formatMoney(Number(v))} />
                    <Bar dataKey="monthly" fill="hsl(220 90% 56%)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" />
              <CardTitle>Recommendations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {duplicates.length > 0 ? (
                duplicates.map((group: any[]) => (
                  <div key={group[0].vendor} className="flex items-start gap-2 p-3 rounded-md bg-muted/50">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                    <div>
                      <div className="font-medium">Possible duplicate: {group[0].vendor}</div>
                      <div className="text-muted-foreground">{group.length} active entries — review whether you need all of them.</div>
                    </div>
                    <Badge variant="outline" className="ml-auto">Save {formatMoney(group.slice(1).reduce((s, x) => s + monthlyEquivalent(x.cost_cents, x.billing_cycle), 0))}/mo</Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">No duplicate vendors detected. Nice work.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}