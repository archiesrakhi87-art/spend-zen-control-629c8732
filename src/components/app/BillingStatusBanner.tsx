import { AlertTriangle, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace-context";
import { useBilling } from "@/hooks/use-billing";
import { formatDate } from "@/lib/format";

/**
 * Billing banners: dunning while a payment is failing, and a read-only notice
 * when the workspace sits at (or above) its plan's subscription limit.
 */
export function BillingStatusBanner() {
  const { currentAccount } = useWorkspace();
  const billing = useBilling(currentAccount?.id);

  const limit = billing.data?.plan?.subscription_limit as number | null | undefined;
  const used = billing.data?.usage?.subscriptions ?? 0;
  const atLimit = typeof limit === "number" && used >= limit;

  if (!billing.inGracePeriod) {
    if (!atLimit) return null;
    return (
      <div
        role="status"
        className="flex flex-wrap items-center gap-3 border-b border-border bg-muted px-4 py-2 text-sm text-foreground"
      >
        <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span>
          You're tracking {used} of {limit} subscriptions on {billing.planName}. Everything you've added stays
          visible and editable — you just can't add new subscriptions until you upgrade.
        </span>
      </div>
    );
  }
  const endsAt = billing.data?.billing?.grace_period_ends_at;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-foreground"
    >
      <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden="true" />
      <span>
        We couldn't process your last payment. Your {billing.planName} features stay on
        {endsAt ? ` until ${formatDate(endsAt)}` : " for now"} — update your card to keep them. If payment
        ultimately fails, we'll move you to Free rather than lock you out.
      </span>
      <Button
        size="sm"
        variant="outline"
        className="ml-auto"
        disabled={billing.openPortal.isPending}
        onClick={() => billing.openPortal.mutate()}
      >
        Update payment method
      </Button>
    </div>
  );
}