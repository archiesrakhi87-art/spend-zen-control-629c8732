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
import { useHasSession } from "@/hooks/use-auth-session";

export function useBilling(accountId: string | null | undefined) {
  const fetchBilling = useServerFn(getAccountBilling);
  const checkout = useServerFn(createCheckoutSession);
  const portal = useServerFn(createPortalSession);
  const confirm = useServerFn(confirmCheckoutSession);
  const queryClient = useQueryClient();
  const confirmedRef = useRef<string | null>(null);
  const checkoutWindowRef = useRef<Window | null>(null);
  const hasSession = useHasSession();

  const query = useQuery({
    queryKey: ["billing", accountId],
    queryFn: () => {
      if (!accountId) throw new Error("Choose a workspace before opening billing.");
      return fetchBilling({ data: { account_id: accountId } });
    },
    enabled: Boolean(accountId) && hasSession === true,
    retry: false,
  });

  // Reconcile straight from the Checkout Session on return, so the new plan shows
  // immediately even if the Stripe webhook is delayed.
  useEffect(() => {
    if (!accountId || hasSession !== true || typeof window === "undefined") return;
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
  }, [accountId, hasSession, confirm, queryClient]);

  const startCheckout = useMutation({
    mutationFn: async (vars: { plan_code: string; interval: CheckoutInterval }) => {
      if (!accountId) throw new Error("Choose a workspace before subscribing.");
      const { url } = await checkout({
        data: { account_id: accountId, ...vars, origin: window.location.origin },
      });
      if (!url) throw new Error("Stripe Checkout did not return a payment link. Please try again.");
      return url;
    },
    onMutate: () => {
      // Open during the click gesture so browsers and the embedded preview do not
      // block Stripe Checkout as an asynchronous popup.
      checkoutWindowRef.current = window.open("about:blank", "_blank");
      if (checkoutWindowRef.current) {
        checkoutWindowRef.current.opener = null;
        checkoutWindowRef.current.document.title = "Opening secure checkout…";
        checkoutWindowRef.current.document.body.textContent = "Opening secure checkout…";
      }
    },
    onSuccess: (url) => {
      const checkoutWindow = checkoutWindowRef.current;
      checkoutWindowRef.current = null;
      if (checkoutWindow && !checkoutWindow.closed) {
        checkoutWindow.location.replace(url);
        toast.success("Secure checkout opened in a new tab.");
        return;
      }
      window.location.assign(url);
    },
    onError: (err: Error) => {
      checkoutWindowRef.current?.close();
      checkoutWindowRef.current = null;
      toast.error(err.message || "Checkout could not be opened. Please try again.");
    },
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