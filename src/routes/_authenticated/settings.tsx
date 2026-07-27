import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, LogOut, ShieldCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useWorkspace } from "@/lib/workspace-context";
import { supabase } from "@/integrations/supabase/client";
import { exportMyData, getNotificationPrefs, upsertNotificationPref } from "@/lib/settings.functions";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — SubSense" },
      { name: "description", content: "Notifications, workspace, and account settings." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Settings,
});

function Settings() {
  const { currentAccount } = useWorkspace();
  const exp = useServerFn(exportMyData);
  const getPrefs = useServerFn(getNotificationPrefs);
  const upsertPref = useServerFn(upsertNotificationPref);
  const [renewalDays, setRenewalDays] = useState(3);
  const [priceIncPct, setPriceIncPct] = useState(10);
  const [renewalOn, setRenewalOn] = useState(true);
  const [priceOn, setPriceOn] = useState(true);

  const { data: prefs } = useQuery({
    queryKey: ["prefs", currentAccount?.id],
    queryFn: async () => {
      const p = await getPrefs({ data: { account_id: currentAccount!.id } });
      const r = p.find((x: any) => x.threshold_type === "renewal_days_before");
      const inc = p.find((x: any) => x.threshold_type === "price_increase_pct");
      if (r) { setRenewalDays(r.threshold_value); setRenewalOn(r.enabled); }
      if (inc) { setPriceIncPct(inc.threshold_value); setPriceOn(inc.enabled); }
      return p;
    },
    enabled: !!currentAccount,
  });
  void prefs;

  async function saveRenewal() {
    await upsertPref({ data: { account_id: currentAccount!.id, channel: "email", threshold_type: "renewal_days_before", threshold_value: renewalDays, enabled: renewalOn } });
    toast.success("Renewal alerts saved");
  }
  async function savePrice() {
    await upsertPref({ data: { account_id: currentAccount!.id, channel: "email", threshold_type: "price_increase_pct", threshold_value: priceIncPct, enabled: priceOn } });
    toast.success("Price alerts saved");
  }

  async function exportData() {
    const data = await exp();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `subsense-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded");
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  if (!currentAccount) return null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage notifications, workspace, and your account.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1 space-y-1">
              <Label htmlFor="rdays">Renewal reminder (days before)</Label>
              <Input id="rdays" type="number" min={1} max={30} value={renewalDays} onChange={(e) => setRenewalDays(parseInt(e.target.value || "0"))} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={renewalOn} onCheckedChange={setRenewalOn} />
              <Button onClick={saveRenewal}>Save</Button>
            </div>
          </div>
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1 space-y-1">
              <Label htmlFor="pct">Alert if price increases more than (%)</Label>
              <Input id="pct" type="number" min={1} max={100} value={priceIncPct} onChange={(e) => setPriceIncPct(parseInt(e.target.value || "0"))} />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={priceOn} onCheckedChange={setPriceOn} />
              <Button onClick={savePrice}>Save</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Email delivery hooks up once you connect a transactional email provider. Preferences save now.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Email receipt scanning</CardTitle></CardHeader>
        <CardContent className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-muted text-muted-foreground">
            <Mail className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <div className="font-medium">Connect your email <span className="ml-2 text-xs text-muted-foreground">(coming soon)</span></div>
            <p className="text-sm text-muted-foreground">
              Optional. When enabled, we'll scan for subscription receipts with read-only OAuth. Revoke access anytime.
            </p>
          </div>
          <Button variant="outline" disabled>Coming soon</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Your data</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">Export your data</div>
              <div className="text-sm text-muted-foreground">Download everything as JSON.</div>
            </div>
            <Button variant="outline" onClick={exportData}><Download className="h-4 w-4" /> Export</Button>
          </div>
          <div className="flex items-center justify-between gap-3 pt-3 border-t">
            <div>
              <div className="font-medium flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-accent" /> Privacy</div>
              <div className="text-sm text-muted-foreground">Row-level security isolates every workspace at the database.</div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 pt-3 border-t">
            <div>
              <div className="font-medium">Sign out</div>
              <div className="text-sm text-muted-foreground">End your session on this device.</div>
            </div>
            <Button variant="outline" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}