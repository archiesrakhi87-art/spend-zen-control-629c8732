import { useEffect, useMemo, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  confirmCheckoutSession,
  createCheckoutSession,
  createPortalSession,
  getAccountBilling,
} from "@/lib/billing.functions";
import type { CheckoutInterval } from "@/lib/billing-constants";

export function useBilling(accountId: string | null | undefined) {
  const fetchBilling = useServerFn(getAccountBilling);
  const checkout = useServerFn(createCheckoutSession);
  const portal = useServerFn(createPortalSession);
  const confirm = useServerFn(confirmCheckoutSession);
  const queryClient = useQueryClient();
  const confirmedRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ["billing", accountId],
    queryFn: () => fetchBilling({ data: { account_id: accountId! } }),
    enabled: Boolean(accountId),
  });

  // Reconcile straight from the Checkout Session on return, so the new plan shows
  // immediately even if the Stripe webhook is delayed.
  useEffect(() => {
    if (!accountId || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (!sessionId || confirmedRef.current === sessionId) return;
    confirmedRef.current = sessionId;
    confirm({ data: { account_id: accountId, session_id: sessionId } })
      .then((res) => {
        if (res?.plan_code) toast.success("Your plan is active.");
        void queryClient.invalidateQueries({ queryKey: ["billing", accountId] });
        params.delete("session_id");
        params.delete("checkout");
        const search = params.toString();
        window.history.replaceState({}, "", window.location.pathname + (search ? `?${search}` : ""));
      })
      .catch((err: Error) => toast.error(err.message));
  }, [accountId, confirm, queryClient]);

  const startCheckout = useMutation({
    mutationFn: async (vars: { plan_code: string; interval: CheckoutInterval }) => {
      const { url } = await checkout({
        data: { account_id: accountId!, ...vars, origin: window.location.origin },
      });
      return url;
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openPortal = useMutation({
    mutationFn: async () => {
      const { url } = await portal({ data: { account_id: accountId!, origin: window.location.origin } });
      return url;
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const planName = query.data?.plan?.name ?? "Free";
  const inGracePeriod = Boolean(query.data?.inGracePeriod);

  return useMemo(
    () => ({ ...query, planName, inGracePeriod, startCheckout, openPortal }),
    [query, planName, inGracePeriod, startCheckout, openPortal],
  );
}