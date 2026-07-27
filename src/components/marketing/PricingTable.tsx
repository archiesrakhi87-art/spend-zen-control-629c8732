import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";

type Plan = {
  code: string;
  name: string;
  audience: string;
  price_monthly_cents: number;
  price_yearly_cents: number;
  features: string[];
  is_contact_sales: boolean;
};

export function PricingTable({
  plans,
  onSelect,
}: {
  plans: Plan[];
  onSelect?: (code: string) => void;
}) {
  const [audience, setAudience] = useState<"personal" | "business">("personal");
  const [yearly, setYearly] = useState(false);
  const filtered = plans.filter((p) => p.audience === audience);
  const highlight = audience === "personal" ? "personal_plus" : "business_growth";

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
        <div className="inline-flex rounded-full border border-border p-1 bg-card">
          <button
            onClick={() => setAudience("personal")}
            className={`px-4 py-1.5 text-sm rounded-full transition-colors ${audience === "personal" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            Personal & Household
          </button>
          <button
            onClick={() => setAudience("business")}
            className={`px-4 py-1.5 text-sm rounded-full transition-colors ${audience === "business" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            Business
          </button>
        </div>
        <div className="inline-flex items-center gap-2 text-sm">
          <span className={yearly ? "text-muted-foreground" : "text-foreground"}>Monthly</span>
          <button
            onClick={() => setYearly((v) => !v)}
            className={`relative h-6 w-11 rounded-full transition-colors ${yearly ? "bg-accent" : "bg-muted"}`}
            aria-label="Toggle annual billing"
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${yearly ? "left-[22px]" : "left-0.5"}`} />
          </button>
          <span className={yearly ? "text-foreground" : "text-muted-foreground"}>
            Yearly <Badge variant="secondary" className="ml-1">Save ~2 months</Badge>
          </span>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {filtered.map((plan) => {
          const isHi = plan.code === highlight;
          const price = yearly ? plan.price_yearly_cents : plan.price_monthly_cents;
          return (
            <Card key={plan.code} className={isHi ? "border-accent shadow-lg relative" : ""}>
              {isHi && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground">
                  <Sparkles className="h-3 w-3 mr-1" /> Most popular
                </Badge>
              )}
              <CardHeader>
                <div className="text-sm text-muted-foreground">{plan.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  {plan.is_contact_sales ? (
                    <span className="text-3xl font-semibold">Custom</span>
                  ) : price === 0 ? (
                    <span className="text-3xl font-semibold">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-semibold">{formatMoney(price)}</span>
                      <span className="text-sm text-muted-foreground">/{yearly ? "yr" : "mo"}</span>
                    </>
                  )}
                </div>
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
                <Button
                  onClick={() => onSelect?.(plan.code)}
                  className="w-full"
                  variant={isHi ? "default" : "outline"}
                >
                  {plan.is_contact_sales ? "Contact sales" : price === 0 ? "Get started" : "Choose plan"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}