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
      { title: "Pricing — SubSense" },
      { name: "description", content: "Simple, transparent pricing for teams and households. Start free, upgrade when you need more." },
      { property: "og:title", content: "SubSense Pricing" },
      { property: "og:description", content: "Simple, transparent pricing for teams and households." },
    ],
  }),
  component: Pricing,
});

const PERSONAL_PLANS = [
  {
    code: "personal_free",
    name: "Free",
    description: "For individuals getting started",
    monthlyCents: 0,
    yearlyCents: 0,
    features: ["Track up to 5 subscriptions", "Basic renewal alerts", "Single user"],
    cta: "Start free",
    popular: false,
  },
  {
    code: "personal_plus",
    name: "Plus",
    description: "For households that want visibility",
    monthlyCents: 499,
    yearlyCents: 3900,
    features: ["Unlimited subscriptions", "Household invites (up to 4)", "Spend insights & duplicate detection", "Price-increase alerts"],
    cta: "Start 14-day trial",
    popular: true,
  },
  {
    code: "personal_family",
    name: "Family",
    description: "For bigger households",
    monthlyCents: 999,
    yearlyCents: 8900,
    features: ["Unlimited household members", "Exportable reports", "Priority support", "Everything in Plus"],
    cta: "Start 14-day trial",
    popular: false,
  },
];

const BUSINESS_PLANS = [
  {
    code: "business_starter",
    name: "Starter",
    description: "For small teams",
    monthlyCents: 1900,
    yearlyCents: 19000,
    seatLimit: "Up to 3 admin seats",
    features: ["Inventory, alerts & basic dashboard", "Manual subscription entry", "Email-receipt scanning (coming soon)"],
    cta: "Start 14-day trial",
    popular: false,
  },
  {
    code: "business_growth",
    name: "Growth",
    description: "For growing SMBs",
    monthlyCents: 4900,
    yearlyCents: 49000,
    seatLimit: "Up to 10 seats",
    features: ["Approval workflows", "Cost allocation & reporting", "CSV/PDF export", "Everything in Starter"],
    cta: "Start 14-day trial",
    popular: true,
  },
  {
    code: "business_enterprise",
    name: "Enterprise",
    description: "For larger organizations",
    monthlyCents: null,
    yearlyCents: null,
    seatLimit: "Unlimited seats",
    features: ["SSO (SAML/OIDC)", "Dedicated support", "Audit-log export", "Custom terms & security review"],
    cta: "Contact sales",
    popular: false,
    contactSales: true,
  },
];

function formatPrice(cents: number | null, period: "mo" | "yr") {
  if (cents === null) return "Custom";
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}/${period}`;
}

function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [openUpgrade, setOpenUpgrade] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState("");

  const handleCta = (plan: { code: string; name: string; contactSales?: boolean }) => {
    if (plan.contactSales) {
      window.location.href = "mailto:hello@subsense.app?subject=Enterprise%20inquiry";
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
          <Badge variant="secondary" className="mb-4">Simple, transparent pricing</Badge>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">Plans for every stage</h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Start free and upgrade when you need more seats, insights, or workflows. Annual plans save roughly two months.
          </p>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-border p-1">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="space-y-14">
          <PlanGroup title="Personal & Household" plans={PERSONAL_PLANS} annual={annual} onCta={handleCta} />
          <PlanGroup title="Business & SMB" plans={BUSINESS_PLANS} annual={annual} onCta={handleCta} />
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          All paid plans include a 14-day free trial. Prices shown in USD and exclude applicable taxes.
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
  annual,
  onCta,
}: {
  title: string;
  plans: {
    code: string;
    name: string;
    description: string;
    monthlyCents: number | null;
    yearlyCents: number | null;
    features: string[];
    cta: string;
    popular: boolean;
    contactSales?: boolean;
    seatLimit?: string;
  }[];
  annual: boolean;
  onCta: (plan: (typeof plans)[number]) => void;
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
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-semibold text-foreground">
                  {annual ? formatPrice(plan.yearlyCents, "yr") : formatPrice(plan.monthlyCents, "mo")}
                </span>
              </div>
              {plan.monthlyCents && plan.monthlyCents > 0 && annual && (
                <div className="text-xs text-muted-foreground">
                  ~${Math.round(plan.yearlyCents! / 12 / 100)}/mo equivalent
                </div>
              )}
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
