import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Search, Pencil, Trash2, Receipt, CheckCircle2, AlertCircle, MailPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useWorkspace } from "@/lib/workspace-context";
import { listSubscriptions, deleteSubscription, markSubscriptionUsed } from "@/lib/subscriptions.functions";
import { SubscriptionDialog } from "@/components/app/SubscriptionDialog";
import { ImportReceiptDialog } from "@/components/app/ImportReceiptDialog";
import { findVendorMatch, toSubscriptionDraft, type ParsedReceipt } from "@/lib/receipt-parsing";
import { SUBSCRIPTION_CATEGORIES } from "@/lib/categories";
import { formatMoney, formatDate, monthlyEquivalent } from "@/lib/format";
import { DEFAULT_UNUSED_DAYS } from "@/lib/settings.functions";

function daysSince(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  return Math.floor(ms / 86400000);
}

export const Route = createFileRoute("/_authenticated/subscriptions")({
  head: () => ({
    meta: [
      { title: "Subscriptions — SpendZen" },
      { name: "description", content: "Manage every subscription in one place." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Subscriptions,
});

function Subscriptions() {
  const { currentAccount } = useWorkspace();
  const fetch = useServerFn(listSubscriptions);
  const del = useServerFn(deleteSubscription);
  const markUsed = useServerFn(markSubscriptionUsed);
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [confirmDel, setConfirmDel] = useState<any>(null);

  const { data: subs, isLoading } = useQuery({
    queryKey: ["subscriptions", currentAccount?.id],
    queryFn: () => fetch({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const filtered = useMemo(() => {
    return (subs ?? []).filter((s: any) => {
      if (category !== "all" && s.category !== category) return false;
      if (status !== "all" && s.status !== status) return false;
      if (q && !s.vendor.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [subs, q, category, status]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Subscription deleted");
      qc.invalidateQueries({ queryKey: ["subscriptions", currentAccount?.id] });
      setConfirmDel(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const usedMut = useMutation({
    mutationFn: (id: string) => markUsed({ data: { id } }),
    onSuccess: () => {
      toast.success("Marked as used today");
      qc.invalidateQueries({ queryKey: ["subscriptions", currentAccount?.id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  function handleParsed(parsed: ParsedReceipt) {
    const match = findVendorMatch((subs ?? []) as any[], parsed.vendor);
    setEditing(toSubscriptionDraft(parsed, match as any));
    setDialogOpen(true);
  }

  if (!currentAccount) return null;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Subscriptions</h1>
          <p className="text-sm text-muted-foreground">{(subs ?? []).length} total</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <MailPlus className="h-4 w-4" /> Import from email
          </Button>
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> Add subscription
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendor" className="pl-9" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="md:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {SUBSCRIPTION_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="md:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="trial">Trial</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      <Card>
        {isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState onAdd={() => { setEditing(null); setDialogOpen(true); }} hasAny={(subs ?? []).length > 0} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Cycle</TableHead>
                <TableHead>Monthly</TableHead>
                <TableHead>Next renewal</TableHead>
                  <TableHead>Last used</TableHead>
                <TableHead>Status</TableHead>
                  <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s: any) => {
                const since = daysSince(s.last_used_at);
                const unused = s.status === "active" && (since === null || since >= DEFAULT_UNUSED_DAYS);
                return (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.vendor}</TableCell>
                  <TableCell className="text-muted-foreground">{s.category}</TableCell>
                  <TableCell>{formatMoney(s.cost_cents)}</TableCell>
                  <TableCell className="capitalize text-muted-foreground">{s.billing_cycle}</TableCell>
                  <TableCell>{formatMoney(monthlyEquivalent(s.cost_cents, s.billing_cycle))}</TableCell>
                  <TableCell>{formatDate(s.next_renewal_date)}</TableCell>
                  <TableCell>
                    {unused ? (
                      <Badge variant="destructive" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {since === null ? "Never" : `${since}d ago`}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">{since === 0 ? "Today" : `${since}d ago`}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={s.status === "active" ? "default" : s.status === "trial" ? "secondary" : "outline"}>{s.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" title="Mark as used today" onClick={() => usedMut.mutate(s.id)} disabled={usedMut.isPending}>
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => { setEditing(s); setDialogOpen(true); }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setConfirmDel(s)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <SubscriptionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        accountId={currentAccount.id}
        editing={editing}
      />

      <ImportReceiptDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        accountId={currentAccount.id}
        onParsed={handleParsed}
      />

      <AlertDialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {confirmDel?.vendor} from your workspace. You can always add it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMut.mutate(confirmDel.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyState({ onAdd, hasAny }: { onAdd: () => void; hasAny: boolean }) {
  return (
    <div className="py-16 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary mb-4">
        <Receipt className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold">{hasAny ? "No matches" : "No subscriptions yet"}</h3>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm mx-auto">
        {hasAny ? "Try clearing filters or search." : "Add your first subscription manually — takes about 20 seconds."}
      </p>
      {!hasAny && (
        <Button className="mt-4" onClick={onAdd}>
          <Plus className="h-4 w-4" /> Add your first subscription
        </Button>
      )}
    </div>
  );
}