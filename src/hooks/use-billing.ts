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
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";

export function useBilling(accountId: string | null | undefined) {
  const fetchBilling = useServerFn(getAccountBilling);
  const checkout = useServerFn(createCheckoutSession);
  const portal = useServerFn(createPortalSession);
  const confirm = useServerFn(confirmCheckoutSession);
  const queryClient = useQueryClient();
  const confirmedRef = useRef<boolean>(false);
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

  // Reconcile from the success query param when the user returns from checkout.
  useEffect(() => {
    if (!accountId || hasSession !== true || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const checkoutSuccess = params.get("checkout");
    if (checkoutSuccess !== "success" || confirmedRef.current) return;
    confirmedRef.current = true;
    confirm({ data: { account_id: accountId } })
      .then((result) => {
        toast.success(
          result?.plan_code
            ? "Payment confirmed — your new plan is active."
            : "Payment received. Your plan updates as soon as the confirmation lands.",
        );
        void queryClient.invalidateQueries({ queryKey: ["billing", accountId] });
        params.delete("checkout");
        params.delete("session_id");
        const search = params.toString();
        window.history.replaceState({}, "", window.location.pathname + (search ? `?${search}` : ""));
      })
      .catch((err: Error) => toast.error(err.message));
  }, [accountId, hasSession, confirm, queryClient]);

  const startCheckout = useMutation({
    mutationFn: async (vars: { plan_code: string; interval: CheckoutInterval }) => {
      if (!accountId) throw new Error("Choose a workspace before subscribing.");
      const payload = await checkout({
        data: { account_id: accountId, ...vars, origin: window.location.origin },
      });
      if (!payload?.priceIds?.length) throw new Error("Checkout did not return any prices. Please try again.");
      return payload;
    },
    onSuccess: async (payload) => {
      await initializePaddle();
      const priceIds = await Promise.all(payload.priceIds.map((id) => getPaddlePriceId(id)));
      window.Paddle.Checkout.open({
        items: priceIds.map((id) => ({ priceId: id, quantity: 1 })),
        customer: payload.customerEmail ? { email: payload.customerEmail } : undefined,
        customData: payload.customData,
        settings: {
          displayMode: "overlay",
          successUrl: payload.successUrl,
          allowLogout: false,
          variant: "one-page",
        },
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Checkout could not be opened. Please try again.");
    },
  });

  const openPortal = useMutation({
    mutationFn: async () => {
      const { url } = await portal({ data: { account_id: accountId!, origin: window.location.origin } });
      return url;
    },
    onSuccess: (url) => {
      window.open(url, "_blank");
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
