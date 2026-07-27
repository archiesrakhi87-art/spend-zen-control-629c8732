import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { PricingTable } from "@/components/marketing/PricingTable";
import { UpgradeModal } from "@/components/app/UpgradeModal";
import { listBillingPlans } from "@/lib/plans.functions";

const plansQuery = () =>
  queryOptions({
    queryKey: ["billing_plans"],
    queryFn: () => listBillingPlans(),
  });

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — SubSense" },
      { name: "description", content: "Simple, transparent pricing for individuals, households, and teams. Start free." },
      { property: "og:title", content: "SubSense Pricing" },
      { property: "og:description", content: "Simple, transparent pricing for individuals, households, and teams." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQuery()),
  component: Pricing,
});

function Pricing() {
  const { data } = useSuspenseQuery(plansQuery());
  const [openUpgrade, setOpenUpgrade] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">Pricing that grows with you</h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Start free. Upgrade when you outgrow it. Cancel anytime — no dark patterns.
          </p>
        </div>
        <PricingTable
          plans={data as any}
          onSelect={(code) => {
            const plan = (data as any).find((p: any) => p.code === code);
            if (plan?.is_contact_sales) {
              window.location.href = "mailto:sales@subsense.app?subject=Enterprise%20inquiry";
              return;
            }
            setOpenUpgrade(plan?.name ?? code);
          }}
        />
      </section>
      <UpgradeModal open={!!openUpgrade} onOpenChange={(o) => !o && setOpenUpgrade(null)} planName={openUpgrade ?? undefined} />
      <SiteFooter />
    </div>
  );
}