import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";
import {
  LEGAL_ENTITY_NAME,
  PADDLE_REFUND_POLICY_URL,
  PADDLE_SUPPORT_URL,
  REFUND_WINDOW_DAYS,
  SUPPORT_EMAIL,
} from "@/lib/legal";

export const Route = createFileRoute("/refunds")({
  head: () => ({
    meta: [
      { title: "Refund Policy — SpendZen" },
      { name: "description", content: `SpendZen offers a ${REFUND_WINDOW_DAYS}-day money-back guarantee. Refunds are processed by Paddle, our Merchant of Record.` },
      { property: "og:title", content: "SpendZen Refund Policy" },
      { property: "og:description", content: `A ${REFUND_WINDOW_DAYS}-day money-back guarantee on SpendZen plans, handled by Paddle.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE_URL}/refunds` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/refunds` }],
  }),
  component: Refunds,
});

function Refunds() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <article className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold">Refund Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>

        <h2 className="mt-8 text-xl font-semibold">{REFUND_WINDOW_DAYS}-day money-back guarantee</h2>
        <p className="text-muted-foreground">
          SpendZen, operated by {LEGAL_ENTITY_NAME}, offers a {REFUND_WINDOW_DAYS}-day money-back guarantee. If you are not
          satisfied with your purchase, you can request a full refund within {REFUND_WINDOW_DAYS} days of your order date. This
          applies to Plus and Business plans on monthly, annual, and lifetime purchases.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Free plan and trials</h2>
        <p className="text-muted-foreground">
          The Free plan costs nothing, and recurring plans include a 14-day free trial. You are not charged until the trial ends,
          and you can cancel at any point during the trial from Settings.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Pay as you go</h2>
        <p className="text-muted-foreground">
          Metered pay-as-you-go charges reflect usage already tracked in the billing period. If you believe a usage charge is
          incorrect, contact us and we will review it and arrange a refund of any amount billed in error.
        </p>

        <h2 className="mt-6 text-xl font-semibold">How to request a refund</h2>
        <p className="text-muted-foreground">
          Our payments and refunds are handled by our Merchant of Record, Paddle. Request a refund at{" "}
          <a href={PADDLE_SUPPORT_URL} className="text-primary underline" target="_blank" rel="noreferrer">paddle.net</a> using the
          email address you used at checkout, or email us at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline">{SUPPORT_EMAIL}</a> and we will pass the request
          on. Approved refunds are returned to the original payment method, typically within 5–10 business days.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Cancellations</h2>
        <p className="text-muted-foreground">
          You can cancel a subscription at any time from Settings. Your plan stays active until the end of the paid period, after
          which the workspace returns to the Free plan.
        </p>

        <h2 className="mt-6 text-xl font-semibold">More information</h2>
        <p className="text-muted-foreground">
          See also{" "}
          <a href={PADDLE_REFUND_POLICY_URL} className="text-primary underline" target="_blank" rel="noreferrer">Paddle's Refund Policy</a>{" "}
          and our <Link to="/terms" className="text-primary underline">Terms of Service</Link>.
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}
