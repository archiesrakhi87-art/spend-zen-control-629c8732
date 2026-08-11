import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace-context";
import { useBilling } from "@/hooks/use-billing";
import { formatDate } from "@/lib/format";

/** Dunning banner: shown while a payment is failing, before any downgrade. */
export function BillingStatusBanner() {
  const { currentAccount } = useWorkspace();
  const billing = useBilling(currentAccount?.id);

  if (!billing.inGracePeriod) return null;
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