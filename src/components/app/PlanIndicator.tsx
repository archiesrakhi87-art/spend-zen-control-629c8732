import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace-context";
import { useBilling } from "@/hooks/use-billing";
import { UpgradeModal } from "./UpgradeModal";

export function PlanIndicator() {
  const { currentAccount } = useWorkspace();
  const billing = useBilling(currentAccount?.id);
  const [open, setOpen] = useState(false);

  const plan = billing.data?.plan;
  const isPaid = Boolean(plan && (plan.price_monthly_cents > 0 || plan.is_metered || plan.price_once_cents > 0));
  const usage = billing.data?.usage;
  const limit = plan?.subscription_limit ?? null;

  return (
    <>
      <div className="rounded-md border border-sidebar-border bg-sidebar-accent/40 p-2 text-xs group-data-[collapsible=icon]:hidden">
        <div className="font-medium text-sidebar-foreground">
          You're on the {billing.planName} plan
        </div>
        {limit !== null && usage && (
          <div className="mt-0.5 text-sidebar-foreground/70">
            {usage.subscriptions} of {limit} subscriptions used
          </div>
        )}
        {!isPaid && (
          <Button size="sm" variant="secondary" className="mt-2 w-full h-7" onClick={() => setOpen(true)}>
            <Sparkles className="h-3 w-3 mr-1" aria-hidden="true" /> Upgrade
          </Button>
        )}
      </div>
      <UpgradeModal open={open} onOpenChange={setOpen} />
    </>
  );
}