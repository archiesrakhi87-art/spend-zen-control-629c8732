import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBSCRIPTION_CATEGORIES, BILLING_CYCLES, SUBSCRIPTION_STATUSES } from "@/lib/categories";
import { upsertSubscription } from "@/lib/subscriptions.functions";

const schema = z.object({
  vendor: z.string().trim().min(1, "Vendor is required").max(120),
  cost: z.string().refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Enter a valid amount"),
  billing_cycle: z.enum(["monthly", "yearly", "quarterly", "weekly", "custom"]),
  category: z.string(),
  status: z.enum(["active", "trial", "paused", "cancelled"]),
  next_renewal_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export function SubscriptionDialog({
  open,
  onOpenChange,
  accountId,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  accountId: string;
  editing?: any;
}) {
  const [form, setForm] = useState({
    vendor: "",
    cost: "",
    billing_cycle: "monthly",
    category: "Streaming",
    status: "active",
    next_renewal_date: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qc = useQueryClient();
  const upsert = useServerFn(upsertSubscription);

  useEffect(() => {
    if (editing) {
      setForm({
        vendor: editing.vendor ?? "",
        cost: ((editing.cost_cents ?? 0) / 100).toString(),
        billing_cycle: editing.billing_cycle ?? "monthly",
        category: editing.category ?? "Streaming",
        status: editing.status ?? "active",
        next_renewal_date: editing.next_renewal_date ?? "",
        notes: editing.notes ?? "",
      });
    } else {
      setForm({ vendor: "", cost: "", billing_cycle: "monthly", category: "Streaming", status: "active", next_renewal_date: "", notes: "" });
    }
    setErrors({});
  }, [editing, open]);

  const mut = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) {
        const e: Record<string, string> = {};
        parsed.error.issues.forEach((i) => (e[String(i.path[0])] = i.message));
        setErrors(e);
        throw new Error("Please fix the errors");
      }
      const cost_cents = Math.round(parseFloat(parsed.data.cost) * 100);
      return upsert({
        data: {
          id: editing?.id,
          account_id: accountId,
          vendor: parsed.data.vendor,
          cost_cents,
          currency: "USD",
          billing_cycle: parsed.data.billing_cycle,
          category: parsed.data.category,
          status: parsed.data.status,
          next_renewal_date: parsed.data.next_renewal_date || null,
          notes: parsed.data.notes || null,
        },
      });
    },
    onSuccess: (result: any) => {
      if (result?.pending) {
        toast.success("Sent for approval — an approver will review it shortly.");
        qc.invalidateQueries({ queryKey: ["approvals", accountId] });
      } else {
        toast.success(editing?.id ? "Subscription updated" : "Subscription added");
      }
      qc.invalidateQueries({ queryKey: ["subscriptions", accountId] });
      onOpenChange(false);
    },
    onError: (e: any) => {
      if (e.message !== "Please fix the errors") toast.error(e.message);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing?.id ? "Edit subscription" : "Add subscription"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1">
            <Label htmlFor="vendor">Vendor</Label>
            <Input id="vendor" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} placeholder="Netflix" />
            {errors.vendor && <p className="text-xs text-destructive">{errors.vendor}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1">
              <Label htmlFor="cost">Cost (USD)</Label>
              <Input id="cost" type="number" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="15.99" />
              {errors.cost && <p className="text-xs text-destructive">{errors.cost}</p>}
            </div>
            <div className="grid gap-1">
              <Label>Billing cycle</Label>
              <Select value={form.billing_cycle} onValueChange={(v) => setForm({ ...form, billing_cycle: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BILLING_CYCLES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="renewal">Next renewal</Label>
            <Input id="renewal" type="date" value={form.next_renewal_date} onChange={(e) => setForm({ ...form, next_renewal_date: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
            {mut.isPending ? "Saving…" : editing?.id ? "Save changes" : "Add subscription"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}