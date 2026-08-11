import { useState } from "react";
import { CreditCard, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useBilling } from "@/hooks/use-billing";
import { useWorkspace } from "@/lib/workspace-context";
import { formatDate } from "@/lib/format";
import { UpgradeModal } from "./UpgradeModal";

export function BillingSettingsCard() {
  const { currentAccount } = useWorkspace();
  const billing = useBilling(currentAccount?.id);
  const [open, setOpen] = useState(false);

  const state = billing.data?.billing;
  const plan = billing.data?.plan;

  return (
    <Card id="billing">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CreditCard className="h-4 w-4" aria-hidden="true" /> Billing & plan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{billing.planName}</span>
          {state?.is_lifetime && <Badge variant="secondary">Lifetime</Badge>}
          {state?.status && state.status !== "active" && <Badge variant="destructive">{state.status}</Badge>}
          {plan?.is_metered && <Badge variant="secondary">Pay as you go</Badge>}
        </div>
        {state?.current_period_end && !state.is_lifetime && (
          <p className="text-sm text-muted-foreground">
            {state.cancel_at_period_end ? "Access ends" : "Renews"} on {formatDate(state.current_period_end)}.
          </p>
        )}
        {billing.data?.usage && (
          <p className="text-sm text-muted-foreground">
            {billing.data.usage.subscriptions} subscriptions · {billing.data.usage.seats} member
            {billing.data.usage.seats === 1 ? "" : "s"}
            {plan?.subscription_limit ? ` · limit ${plan.subscription_limit}` : ""}
          </p>
        )}
        {billing.data && !billing.data.stripeReady && (
          <p className="text-sm text-muted-foreground">
            Checkout is not connected yet. Once payments are enabled, upgrades and invoices appear here.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setOpen(true)}>Change plan</Button>
          <Button
            variant="outline"
            disabled={!state?.customer_id || billing.openPortal.isPending}
            onClick={() => billing.openPortal.mutate()}
          >
            Manage billing <ExternalLink className="h-3.5 w-3.5 ml-1.5" aria-hidden="true" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Upgrade, downgrade, cancel, update your payment method and download invoices in the billing portal —
          cancelling takes the same two clicks as subscribing.
        </p>
      </CardContent>
      <UpgradeModal open={open} onOpenChange={setOpen} />
    </Card>
  );
}