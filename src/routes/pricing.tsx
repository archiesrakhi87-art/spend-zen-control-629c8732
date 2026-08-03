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
      { name: "description", content: "Personal plans from $3.99/mo and business plans from $19/mo. Start with a 14-day free trial." },
      { property: "og:title", content: "SpendZen Pricing" },
      { property: "og:description", content: "Plus $3.99/mo, Family $8.99/mo, Business from $19/mo — 14-day free trial." },
    ],
  }),
  component: Pricing,
});

const TRIAL_COPY = "14-day free trial";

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
    code: "personal_plus",
    name: "Plus",
    description: "For individuals who want the full picture",
    priceCents: 399,
    priceNote: `Per month · ${TRIAL_COPY}`,
    features: [
      "Unlimited subscriptions",
      "Household invites (up to 4)",
      "Spend insights & duplicate detection",
      "Price-increase alerts",
    ],
    cta: `Start ${TRIAL_COPY}`,
    popular: true,
  },
  {
    code: "personal_family",
    name: "Family",
    description: "For households sharing many services",
    priceCents: 899,
    priceNote: `Per month · ${TRIAL_COPY}`,
    features: [
      "Everything in Plus",
      "Unlimited household members",
      "Exportable reports",
      "Priority support",
    ],
    cta: `Start ${TRIAL_COPY}`,
    popular: false,
  },
];

const BUSINESS_PLANS: PricingPlan[] = [
  {
    code: "business_starter",
    name: "Starter",
    description: "For small teams getting organized",
    priceCents: 1900,
    priceNote: `Per month · ${TRIAL_COPY}`,
    seatLimit: "Up to 3 admin seats",
    features: ["Subscription inventory", "Renewal & price alerts", "Basic dashboard"],
    cta: `Start ${TRIAL_COPY}`,
    popular: false,
  },
  {
    code: "business_growth",
    name: "Growth",
    description: "For SMBs with approvals and cost centers",
    priceCents: 4900,
    priceNote: `Per month · ${TRIAL_COPY}`,
    seatLimit: "Up to 10 seats",
    features: [
      "Everything in Starter",
      "Approval workflows",
      "Cost allocation & reporting",
      "CSV/PDF export",
    ],
    cta: `Start ${TRIAL_COPY}`,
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
          <Badge variant="secondary" className="mb-4">14-day free trial on every paid plan</Badge>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">Simple, transparent pricing</h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Start free, upgrade when you need more. Plus is $3.99/mo, Family is $8.99/mo, and business plans
            start at $19/mo — all with a 14-day free trial.
          </p>
        </div>

        <div className="space-y-14">
          <PlanGroup title="Personal & Household" plans={PERSONAL_PLANS} onCta={handleCta} />
          <PlanGroup title="Business & SMB" plans={BUSINESS_PLANS} onCta={handleCta} />
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          All paid plans start with a 14-day free trial. Prices shown in USD per month and exclude applicable taxes.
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
      <div className="grid gap-6 md:grid-cols-3">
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
                  <span className="text-sm text-muted-foreground">/mo</span>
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
