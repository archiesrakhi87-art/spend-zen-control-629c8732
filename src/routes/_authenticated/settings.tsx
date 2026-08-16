import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, LogOut, ShieldCheck, Mail, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useWorkspace } from "@/lib/workspace-context";
import { NOTIFICATION_CHANNELS, THRESHOLD_TYPES } from "@/lib/notifications";
import { BillingSettingsCard } from "@/components/app/BillingSettingsCard";
import { ImportReceiptDialog } from "@/components/app/ImportReceiptDialog";
import { SubscriptionDialog } from "@/components/app/SubscriptionDialog";
import { listSubscriptions } from "@/lib/subscriptions.functions";
import { findVendorMatch, toSubscriptionDraft, type ParsedReceipt } from "@/lib/receipt-parsing";
import { supabase } from "@/integrations/supabase/client";
import {
  exportMyData,
  getNotificationPrefs,
  upsertNotificationPref,
  requestAccountDeletion,
  cancelAccountDeletion,
} from "@/lib/settings.functions";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — SpendZen" },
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
  const reqDel = useServerFn(requestAccountDeletion);
  const cancelDel = useServerFn(cancelAccountDeletion);
  const qc = useQueryClient();
  const [renewalDays, setRenewalDays] = useState(3);
  const [priceIncPct, setPriceIncPct] = useState(10);
  const [renewalOn, setRenewalOn] = useState(true);
  const [priceOn, setPriceOn] = useState(true);
  const [renewalEmail, setRenewalEmail] = useState(true);
  const [priceEmail, setPriceEmail] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [reviewDraft, setReviewDraft] = useState<any>(null);
  const fetchSubs = useServerFn(listSubscriptions);

  const { data: subsForMatch } = useQuery({
    queryKey: ["subscriptions", currentAccount?.id],
    queryFn: () => fetchSubs({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount && importOpen,
  });

  function handleParsed(parsed: ParsedReceipt) {
    const match = findVendorMatch((subsForMatch ?? []) as any[], parsed.vendor);
    setReviewDraft(toSubscriptionDraft(parsed, match as any));
  }

  const { data: prefs } = useQuery({
    queryKey: ["prefs", currentAccount?.id],
    queryFn: async () => {
      const p = await getPrefs({ data: { account_id: currentAccount!.id } });
      const byChannel = (type: string, channel: string) =>
        p.find((x: any) => x.threshold_type === type && x.channel === channel);
      const r = byChannel(THRESHOLD_TYPES.renewalDaysBefore, NOTIFICATION_CHANNELS.inApp);
      const inc = byChannel(THRESHOLD_TYPES.priceIncreasePct, NOTIFICATION_CHANNELS.inApp);
      const rMail = byChannel(THRESHOLD_TYPES.renewalDaysBefore, NOTIFICATION_CHANNELS.email);
      const incMail = byChannel(THRESHOLD_TYPES.priceIncreasePct, NOTIFICATION_CHANNELS.email);
      if (r) { setRenewalDays(Number(r.threshold_value)); setRenewalOn(r.enabled); }
      if (inc) { setPriceIncPct(Number(inc.threshold_value)); setPriceOn(inc.enabled); }
      if (rMail) { setRenewalDays(Number(rMail.threshold_value)); setRenewalEmail(rMail.enabled); }
      if (incMail) { setPriceIncPct(Number(incMail.threshold_value)); setPriceEmail(incMail.enabled); }
      return p;
    },
    enabled: !!currentAccount,
  });
  void prefs;

  async function saveRenewal() {
    const base = { account_id: currentAccount!.id, threshold_type: THRESHOLD_TYPES.renewalDaysBefore, threshold_value: renewalDays } as const;
    await Promise.all([
      upsertPref({ data: { ...base, channel: NOTIFICATION_CHANNELS.inApp, enabled: renewalOn } }),
      upsertPref({ data: { ...base, channel: NOTIFICATION_CHANNELS.email, enabled: renewalEmail } }),
    ]);
    toast.success("Renewal alerts saved");
  }
  async function savePrice() {
    const base = { account_id: currentAccount!.id, threshold_type: THRESHOLD_TYPES.priceIncreasePct, threshold_value: priceIncPct } as const;
    await Promise.all([
      upsertPref({ data: { ...base, channel: NOTIFICATION_CHANNELS.inApp, enabled: priceOn } }),
      upsertPref({ data: { ...base, channel: NOTIFICATION_CHANNELS.email, enabled: priceEmail } }),
    ]);
    toast.success("Price alerts saved");
  }

  async function exportData() {
    const data = await exp();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spendzen-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded");
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  const requestDelMut = useMutation({
    mutationFn: () => reqDel({ data: { account_id: currentAccount!.id } }),
    onSuccess: () => {
      toast.success("Workspace scheduled for deletion in 30 days");
      qc.invalidateQueries({ queryKey: ["my-accounts"] });
      window.location.reload();
    },
    onError: (e: any) => toast.error(e.message),
  });
  const cancelDelMut = useMutation({
    mutationFn: () => cancelDel({ data: { account_id: currentAccount!.id } }),
    onSuccess: () => {
      toast.success("Deletion cancelled");
      qc.invalidateQueries({ queryKey: ["my-accounts"] });
      window.location.reload();
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (!currentAccount) return null;

  const deletionAt = currentAccount.deletion_requested_at ? new Date(currentAccount.deletion_requested_at) : null;
  const deletesOn = deletionAt ? new Date(deletionAt.getTime() + 30 * 86400000) : null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage notifications, workspace, and your account.</p>
      </div>

      <BillingSettingsCard />

      {deletesOn && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="pt-6 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
            <div className="flex-1">
              <div className="font-medium">This workspace is scheduled for deletion</div>
              <p className="text-sm text-muted-foreground">
                All data will be permanently removed on {deletesOn.toLocaleDateString()}. You can restore it any time before then.
              </p>
            </div>
            <Button variant="outline" onClick={() => cancelDelMut.mutate()} disabled={cancelDelMut.isPending}>
              Cancel deletion
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Notifications</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="rdays">Renewal reminder (days before)</Label>
              <Input id="rdays" type="number" min={1} max={30} value={renewalDays} onChange={(e) => setRenewalDays(parseInt(e.target.value || "0"))} />
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={renewalOn} onCheckedChange={setRenewalOn} /> In-app
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={renewalEmail} onCheckedChange={setRenewalEmail} /> Email
              </label>
              <Button onClick={saveRenewal}>Save</Button>
            </div>
          </div>
          <div className="space-y-3 pt-4 border-t">
            <div className="space-y-1">
              <Label htmlFor="pct">Alert if price increases more than (%)</Label>
              <Input id="pct" type="number" min={1} max={100} value={priceIncPct} onChange={(e) => setPriceIncPct(parseInt(e.target.value || "0"))} />
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={priceOn} onCheckedChange={setPriceOn} /> In-app
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={priceEmail} onCheckedChange={setPriceEmail} /> Email
              </label>
              <Button onClick={savePrice}>Save</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            In-app alerts appear in the bell menu right away. Email alerts start sending once your sender domain is verified.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Email receipt import</CardTitle></CardHeader>
        <CardContent className="flex items-start gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-muted text-muted-foreground">
            <Mail className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <div className="font-medium">Import a receipt email</div>
            <p className="text-sm text-muted-foreground">
              Paste or upload a billing receipt and we'll extract the vendor, amount, billing frequency and next
              renewal date for you to review. Automatic inbox scanning with read-only OAuth is coming later.
            </p>
          </div>
          <Button variant="outline" onClick={() => setImportOpen(true)}>Import receipt</Button>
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

      <Card className="border-destructive/40">
        <CardHeader><CardTitle className="text-destructive">Danger zone</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">Delete this workspace</div>
              <div className="text-sm text-muted-foreground">
                Schedules deletion in 30 days. You can cancel any time before then to restore access.
              </div>
            </div>
            {!deletionAt && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete workspace</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete “{currentAccount.name}”?</AlertDialogTitle>
                    <AlertDialogDescription>
                      We'll keep your data for 30 days so you can recover it. After that it's permanently removed.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => requestDelMut.mutate()}>Schedule deletion</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <p className="text-xs text-muted-foreground pt-2 border-t">
            Forgot your password? Use the “Forgot password?” link on the sign-in page — we'll email you a reset link.
          </p>
        </CardContent>
      </Card>

      <ImportReceiptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        accountId={currentAccount.id}
        onParsed={handleParsed}
      />
      <SubscriptionDialog
        open={!!reviewDraft}
        onOpenChange={(o) => !o && setReviewDraft(null)}
        accountId={currentAccount.id}
        editing={reviewDraft}
      />
    </div>
  );
}