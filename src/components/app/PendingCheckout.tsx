import { useEffect, useRef } from "react";
import { useWorkspace } from "@/lib/workspace-context";
import { useBilling } from "@/hooks/use-billing";
import { PENDING_CHECKOUT_KEY, type CheckoutInterval } from "@/lib/billing-constants";

/** Resumes a checkout that was chosen on the public pricing page before signing in. */
export function PendingCheckout() {
  const { currentAccount } = useWorkspace();
  const billing = useBilling(currentAccount?.id);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !currentAccount) return;
    const raw = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
    if (!raw) return;
    sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
    try {
      const parsed = JSON.parse(raw) as { plan_code: string; interval: CheckoutInterval };
      if (!parsed?.plan_code || !parsed?.interval) return;
      started.current = true;
      billing.startCheckout.mutate(parsed);
    } catch {
      /* ignore malformed value */
    }
  }, [currentAccount, billing.startCheckout]);

  return null;
}