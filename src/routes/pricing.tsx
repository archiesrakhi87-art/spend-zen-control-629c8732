import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UpgradeModal } from "@/components/app/UpgradeModal";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — SpendZen" },
      { name: "description", content: "One-time lifetime pricing: $20 for households, $50 for SMBs. Start with a 1-month free trial." },
      { property: "og:title", content: "SpendZen Pricing" },
      { property: "og:description", content: "$20 lifetime for households, $50 lifetime for SMBs. 1-month free trial." },
    ],
  }),
  component: Pricing,
});

const TRIAL_COPY = "1-month free trial";

type PricingPlan = {
  code: string;
  name: string;
  description: string;
  priceCents: number | null;
  priceNote: string;
  features: string[];
  cta: string;
  popular: boolean;
  contactSales?: boolean;
  seatLimit?: string;
};

const PERSONAL_PLANS: PricingPlan[] = [
  {
    code: "personal_free",
    name: "Free",
    description: "For individuals getting started",
    priceCents: 0,
    priceNote: "Always free",
    features: ["Track up to 5 subscriptions", "Basic renewal alerts", "Single user"],
    cta: "Start free",
    popular: false,
  },
  {
    code: "household_lifetime",
    name: "Household Lifetime",
    description: "Everything for your household, forever",
    priceCents: 2000,
    priceNote: `One-time payment · ${TRIAL_COPY}`,
    features: [
      "Unlimited subscriptions",
      "Unlimited household members",
      "Spend insights & duplicate detection",
      "Price-increase & renewal alerts",
      "Exportable reports",
      "All future household features included",
    ],
    cta: "Start 1-month free trial",
    popular: true,
  },
];

const BUSINESS_PLANS: PricingPlan[] = [
  {
    code: "business_lifetime",
    name: "Business Lifetime",
    description: "For SMBs and growing teams",
    priceCents: 5000,
    priceNote: `One-time payment · ${TRIAL_COPY}`,
    seatLimit: "Unlimited seats",
    features: [
      "Everything in Household Lifetime",
      "Approval workflows",
      "Cost allocation & reporting",
      "CSV/PDF export",
      "Audit log",
    ],
    cta: "Start 1-month free trial",
    popular: true,
  },
  {
    code: "business_enterprise",
    name: "Enterprise",
    description: "For larger organizations",
    priceCents: null,
    priceNote: "Custom terms",
    seatLimit: "Unlimited seats",
    features: ["SSO (SAML/OIDC)", "Dedicated support", "Audit-log export", "Custom terms & security review"],
    cta: "Contact sales",
    popular: false,
    contactSales: true,
  },
];

function formatPrice(cents: number | null) {
  if (cents === null) return "Custom";
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function Pricing() {
  const [openUpgrade, setOpenUpgrade] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState("");

  const handleCta = (plan: PricingPlan) => {
    if (plan.contactSales) {
      window.location.href = "mailto:hello@spendzen.app?subject=Enterprise%20inquiry";
      return;
    }
    if (plan.code === "personal_free") {
      window.location.href = "/auth?mode=signup";
      return;
    }
    setUpgradePlan(plan.name);
    setOpenUpgrade(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-4">Pay once, own it for life</Badge>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">Simple lifetime pricing</h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            No monthly bills to track your monthly bills. $20 once for households, $50 once for SMBs — with a
            1-month free trial before you pay.
          </p>
        </div>

        <div className="space-y-14">
          <PlanGroup title="Personal & Household" plans={PERSONAL_PLANS} onCta={handleCta} />
          <PlanGroup title="Business & SMB" plans={BUSINESS_PLANS} onCta={handleCta} />
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          All paid plans start with a 1-month free trial. Prices shown in USD, one-time, and exclude applicable taxes.
        </p>
      </section>
      <UpgradeModal open={openUpgrade} onOpenChange={setOpenUpgrade} planName={upgradePlan} />
      <SiteFooter />
    </div>
  );
}

function PlanGroup({
  title,
  plans,
  onCta,
}: {
  title: string;
  plans: PricingPlan[];
  onCta: (plan: PricingPlan) => void;
}) {
  return (
    <div>
      <h2 className="text-2xl font-semibold text-foreground mb-6">{title}</h2>
      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((plan) => (
          <Card key={plan.code} className={`relative ${plan.popular ? "border-accent shadow-lg" : "border-border"}`}>
            {plan.popular && (
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground">Most popular</Badge>
            )}
            <CardHeader className="pt-6">
              <div className="text-sm font-medium text-foreground">{plan.name}</div>
              <div className="text-sm text-muted-foreground">{plan.description}</div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-semibold text-foreground">{formatPrice(plan.priceCents)}</span>
                {plan.priceCents !== null && plan.priceCents > 0 && (
                  <span className="text-sm text-muted-foreground">lifetime</span>
                )}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{plan.priceNote}</div>
              {plan.seatLimit && <div className="mt-1 text-xs text-muted-foreground">{plan.seatLimit}</div>}
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button className="w-full" variant={plan.popular ? "default" : "outline"} onClick={() => onCta(plan)}>
                {plan.cta}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
