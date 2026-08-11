import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingIntervalToggle, PlanCard, type BillingPlan } from "@/components/marketing/PlanCard";
import { listBillingPlans } from "@/lib/plans.functions";
import { useBilling } from "@/hooks/use-billing";
import { useWorkspace } from "@/lib/workspace-context";
import { ENTERPRISE_MAILTO, type CheckoutInterval } from "@/lib/billing-constants";

export function UpgradeModal({
  open,
  onOpenChange,
  reason,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  reason?: string;
}) {
  const { currentAccount } = useWorkspace();
  const fetchPlans = useServerFn(listBillingPlans);
  const billing = useBilling(currentAccount?.id);
  const [yearly, setYearly] = useState(false);

  const { data: plans } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: () => fetchPlans() as Promise<BillingPlan[]>,
    enabled: open,
  });

  const upgradable = (plans ?? []).filter(
    (p) => p.audience === currentAccount?.account_type && (p.is_metered || p.price_monthly_cents > 0 || p.price_once_cents > 0 || p.is_contact_sales),
  );

  function handleSelect(plan: BillingPlan, interval: CheckoutInterval | "free" | "contact") {
    if (interval === "contact") {
      window.location.href = ENTERPRISE_MAILTO;
      return;
    }
    if (interval === "free") return;
    billing.startCheckout.mutate({ plan_code: plan.code, interval });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upgrade your plan</DialogTitle>
          <DialogDescription>
            {reason ?? "Unlock unlimited subscriptions, more members and deeper insights."} You keep everything
            you've already added.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-2">
          <BillingIntervalToggle yearly={yearly} onChange={setYearly} />
        </div>
        {!plans ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upgradable.map((plan) => (
              <PlanCard
                key={plan.code}
                plan={plan}
                yearly={yearly}
                currentPlanCode={currentAccount?.plan_code}
                busy={billing.startCheckout.isPending}
                onSelect={handleSelect}
              />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}