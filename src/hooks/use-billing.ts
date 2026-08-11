import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { createCheckoutSession, createPortalSession, getAccountBilling } from "@/lib/billing.functions";
import type { CheckoutInterval } from "@/lib/billing-constants";

export function useBilling(accountId: string | null | undefined) {
  const fetchBilling = useServerFn(getAccountBilling);
  const checkout = useServerFn(createCheckoutSession);
  const portal = useServerFn(createPortalSession);

  const query = useQuery({
    queryKey: ["billing", accountId],
    queryFn: () => fetchBilling({ data: { account_id: accountId! } }),
    enabled: Boolean(accountId),
  });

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