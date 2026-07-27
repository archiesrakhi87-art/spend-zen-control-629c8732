import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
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
      { name: "description", content: "One-time $20 for lifetime access to SubSense. Start with a 1-month free trial — no card required." },
      { property: "og:title", content: "SubSense Pricing" },
      { property: "og:description", content: "One-time $20 for lifetime access. 1-month free trial." },
    ],
  }),
  component: Pricing,
});

const LIFETIME_FEATURES = [
  "Unlimited subscriptions",
  "Renewal & price-increase alerts",
  "Spend insights & duplicate detection",
  "Business & household workspaces",
  "Exportable reports (CSV / JSON)",
  "All future updates included",
];

function Pricing() {
  const [openUpgrade, setOpenUpgrade] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-6 py-20">
        <div className="text-center mb-12">
          <Badge variant="secondary" className="mb-4">
            <Sparkles className="h-3 w-3 mr-1" /> One price. Forever.
          </Badge>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
            $20 once. Yours for life.
          </h1>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Try SubSense free for 1 month — no credit card required. Love it? Pay $20 once and keep every feature forever. No subscriptions, no upsells.
          </p>
        </div>

        <Card className="border-accent shadow-lg relative max-w-md mx-auto">
          <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground">
            <Sparkles className="h-3 w-3 mr-1" /> Lifetime deal
          </Badge>
          <CardHeader className="text-center pt-8">
            <div className="text-sm text-muted-foreground">SubSense Lifetime</div>
            <div className="mt-2 flex items-baseline justify-center gap-1">
              <span className="text-5xl font-semibold">$20</span>
              <span className="text-sm text-muted-foreground">one-time</span>
            </div>
            <div className="mt-2 text-sm text-accent font-medium">
              1-month free trial — no card required
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <ul className="space-y-2 text-sm">
              {LIFETIME_FEATURES.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button className="w-full" onClick={() => setOpenUpgrade(true)}>
              Start 1-month free trial
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              Cancel anytime during the trial. If you keep it, one payment of $20 unlocks lifetime access.
            </p>
          </CardContent>
        </Card>
      </section>
      <UpgradeModal open={openUpgrade} onOpenChange={setOpenUpgrade} planName="SubSense Lifetime" />
      <SiteFooter />
    </div>
  );
}