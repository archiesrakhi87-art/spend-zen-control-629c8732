import { Check } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { METERED_FREE_SUBSCRIPTIONS, TRIAL_DAYS, type CheckoutInterval } from "@/lib/billing-constants";

export type BillingPlan = {
  code: string;
  name: string;
  audience: string;
  tagline: string | null;
  price_monthly_cents: number;
  price_yearly_cents: number;
  price_once_cents: number;
  billing_interval: string;
  is_metered: boolean;
  metered_unit: string | null;
  metered_unit_price_cents: number;
  metered_seat_price_cents: number;
  subscription_limit: number | null;
  seat_limit: number | null;
  household_limit: number | null;
  is_contact_sales: boolean;
  features: string[];
  currency: string;
};

function meteredHeadline(plan: BillingPlan) {
  if (plan.metered_seat_price_cents > 0) {
    return `${formatMoney(plan.metered_seat_price_cents)}/seat`;
  }
  return formatMoney(plan.metered_unit_price_cents);
}

function meteredNote(plan: BillingPlan) {
  const perSub = `${formatMoney(plan.metered_unit_price_cents)} per subscription/month after your first ${METERED_FREE_SUBSCRIPTIONS}`;
  if (plan.metered_seat_price_cents > 0) {
    return `per month, plus ${perSub} — no commitment`;
  }
  return `${perSub} — no commitment`;
}

export function PlanCard({
  plan,
  yearly,
  highlighted,
  currentPlanCode,
  busy,
  onSelect,
}: {
  plan: BillingPlan;
  yearly: boolean;
  highlighted?: boolean;
  currentPlanCode?: string | null;
  busy?: boolean;
  onSelect: (plan: BillingPlan, interval: CheckoutInterval | "free" | "contact") => void;
}) {
  const isCurrent = currentPlanCode === plan.code;
  const isFree =
    !plan.is_metered &&
    !plan.is_contact_sales &&
    plan.price_monthly_cents === 0 &&
    plan.price_once_cents === 0;
  const isLifetime = plan.billing_interval === "one_time";
  const isRecurring = !isFree && !isLifetime && !plan.is_metered && !plan.is_contact_sales;

  let priceLabel: string;
  let unitLabel = "";
  let note = "";

  if (plan.is_contact_sales) {
    priceLabel = "Custom";
    note = "Talk to us about seats, SSO and terms";
  } else if (isFree) {
    priceLabel = "Free";
    note = "Always free";
  } else if (plan.is_metered) {
    priceLabel = meteredHeadline(plan);
    note = meteredNote(plan);
  } else if (isLifetime) {
    priceLabel = formatMoney(plan.price_once_cents);
    unitLabel = "once";
    note = "One payment, yours forever";
  } else {
    priceLabel = formatMoney(yearly ? plan.price_yearly_cents : plan.price_monthly_cents);
    unitLabel = yearly ? "/yr" : "/mo";
    note = `${TRIAL_DAYS}-day free trial · ${yearly ? "then billed yearly — about 2 months free" : "then billed monthly"}`;
  }

  const interval: CheckoutInterval | "free" | "contact" = plan.is_contact_sales
    ? "contact"
    : isFree
      ? "free"
      : plan.is_metered
        ? "metered"
        : isLifetime
          ? "one_time"
          : yearly
            ? "year"
            : "month";

  const cta = plan.is_contact_sales
    ? "Contact sales"
    : isFree
      ? "Start free"
      : isLifetime
        ? "Buy lifetime"
        : plan.is_metered
          ? "Start pay as you go"
          : `Start ${TRIAL_DAYS}-day trial`;

  return (
    <Card
      className={`relative flex flex-col border-4 border-ink shadow-hard-lg transition-transform duration-300 hover:rotate-0 ${
        highlighted ? "bg-brand-orange text-on-brand md:-rotate-2 md:scale-105" : "bg-card md:rotate-1"
      }`}
    >
      {highlighted && (
        <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-ink bg-brand-violet text-on-brand uppercase tracking-widest">
          Most popular
        </Badge>
      )}
      <CardHeader className="pt-6">
        <div className={`font-display text-lg font-bold uppercase ${highlighted ? "" : "text-foreground"}`}>
          {plan.name}
        </div>
        {plan.tagline && (
          <div className={`text-sm ${highlighted ? "opacity-90" : "text-muted-foreground"}`}>{plan.tagline}</div>
        )}
        <div className="mt-3 flex items-baseline gap-1">
          <span className={`font-display text-4xl font-bold ${highlighted ? "" : "text-foreground"}`}>
            {priceLabel}
          </span>
          {unitLabel && (
            <span className={`text-sm ${highlighted ? "opacity-90" : "text-muted-foreground"}`}>{unitLabel}</span>
          )}
        </div>
        <div className={`mt-1 text-xs min-h-8 ${highlighted ? "opacity-90" : "text-muted-foreground"}`}>{note}</div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <ul className="space-y-2 text-sm">
          {plan.features.map((f) => (
            <li key={f} className="flex gap-2">
              <Check
                className={`h-4 w-4 shrink-0 mt-0.5 ${highlighted ? "" : "text-brand-pink"}`}
                aria-hidden="true"
              />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <Button
          className={`w-full press border-2 border-ink shadow-hard-sm ${
            highlighted ? "bg-ink text-background hover:bg-ink" : ""
          }`}
          variant={highlighted ? "default" : "outline"}
          disabled={isCurrent || busy}
          onClick={() => onSelect(plan, interval)}
        >
          {isCurrent ? "Current plan" : cta}
        </Button>
      </CardContent>
    </Card>
  );
}

export function BillingIntervalToggle({
  yearly,
  onChange,
}: {
  yearly: boolean;
  onChange: (yearly: boolean) => void;
}) {
  return (
    <div className="inline-flex items-center gap-2 text-sm">
      <span className={yearly ? "text-muted-foreground" : "text-foreground"}>Monthly</span>
      <button
        type="button"
        role="switch"
        aria-checked={yearly}
        aria-label="Bill annually"
        onClick={() => onChange(!yearly)}
        className={`relative h-6 w-11 rounded-full border-2 border-ink transition-colors ${yearly ? "bg-brand-pink" : "bg-muted"}`}
      >
        <span
          className={`absolute top-0 h-5 w-5 rounded-full border-2 border-ink bg-card transition-all ${yearly ? "left-[22px]" : "left-0"}`}
        />
      </button>
      <span className={yearly ? "text-foreground" : "text-muted-foreground"}>Yearly</span>
      <Badge variant="secondary" className="border-2 border-ink">Save ~2 months</Badge>
    </div>
  );
}