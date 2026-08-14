import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingIntervalToggle, PlanCard, type BillingPlan } from "@/components/marketing/PlanCard";
import { listBillingPlans } from "@/lib/plans.functions";
import { ENTERPRISE_MAILTO, PENDING_CHECKOUT_KEY, type CheckoutInterval } from "@/lib/billing-constants";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — SpendZen" },
      {
        name: "description",
        content:
          "Start free, pay $0.35 per subscription as you go, or go unlimited from $3.59/mo. Lifetime plans available. No bank linking required.",
      },
      { property: "og:title", content: "SpendZen Pricing" },
      {
        property: "og:description",
        content: "Free, pay-as-you-go, monthly/annual and lifetime plans for households and SMBs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE_URL}/pricing` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/pricing` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "SpendZen",
          description:
            "Subscription spend management for households and SMBs — no bank linking required.",
          url: `${SITE_URL}/pricing`,
          brand: { "@type": "Brand", name: "SpendZen" },
          offers: [
            { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
            { "@type": "Offer", name: "Plus (monthly)", price: "3.59", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
            { "@type": "Offer", name: "Plus (lifetime)", price: "35.00", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
            { "@type": "Offer", name: "Business (monthly)", price: "13.50", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
            { "@type": "Offer", name: "Business (lifetime)", price: "224.00", priceCurrency: "USD", url: `${SITE_URL}/pricing` },
          ],
        }),
      },
    ],
  }),
  component: Pricing,
});

const AUDIENCES = [
  { key: "personal", label: "Personal & Household", highlight: "personal_plus" },
  { key: "business", label: "Business & SMB", highlight: "business" },
] as const;

function Pricing() {
  const fetchPlans = useServerFn(listBillingPlans);
  const [yearly, setYearly] = useState(false);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: () => fetchPlans() as Promise<BillingPlan[]>,
  });

  function handleSelect(plan: BillingPlan, interval: CheckoutInterval | "free" | "contact") {
    if (interval === "contact") {
      window.location.href = ENTERPRISE_MAILTO;
      return;
    }
    if (interval === "free") {
      window.location.href = "/auth?mode=signup";
      return;
    }
    // Remember the choice so checkout resumes automatically once signed in.
    sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify({ plan_code: plan.code, interval }));
    window.location.href = `/auth?mode=signup`;
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-4">No bank linking. Cancel anytime.</Badge>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
            Simple, transparent pricing
          </h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Track five subscriptions free forever. Beyond that, pay only for what you track, subscribe
            monthly or yearly, or buy once and own it for life.
          </p>
          <div className="mt-6 flex justify-center">
            <BillingIntervalToggle yearly={yearly} onChange={setYearly} />
          </div>
        </div>

        {isLoading || !plans ? (
          <div className="grid gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-96 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-16">
            {AUDIENCES.map((audience) => {
              const group = plans.filter((p) => p.audience === audience.key);
              return (
                <div key={audience.key}>
                  <h2 className="text-2xl font-semibold text-foreground mb-6">{audience.label}</h2>
                  <div
                    className={`grid gap-6 md:grid-cols-2 ${group.length > 4 ? "xl:grid-cols-5" : "xl:grid-cols-4"}`}
                  >
                    {group.map((plan) => (
                      <PlanCard
                        key={plan.code}
                        plan={plan}
                        yearly={yearly}
                        highlighted={plan.code === audience.highlight}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-12 text-center text-sm text-muted-foreground">
          Prices in USD and exclude applicable taxes. Pay-as-you-go is billed monthly in arrears for usage
          above the free allowance — no minimum, cancel anytime.
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}
