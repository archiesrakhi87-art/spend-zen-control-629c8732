import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";
import { LEGAL_ENTITY_NAME, PADDLE_BUYER_TERMS_URL, REFUND_WINDOW_DAYS, SUPPORT_EMAIL } from "@/lib/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — SpendZen" },
      { name: "description", content: "The terms that govern your use of SpendZen, operated by Subscription Tracker." },
      { property: "og:title", content: "SpendZen Terms of Service" },
      { property: "og:description", content: "The terms that govern your use of SpendZen, operated by Subscription Tracker." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE_URL}/terms` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/terms` }],
  }),
  component: Terms,
});

function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <article className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold">Terms of Service</h1>
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>

        <h2 className="mt-8 text-xl font-semibold">1. Who you are contracting with</h2>
        <p className="text-muted-foreground">
          SpendZen (the "Service") is operated by {LEGAL_ENTITY_NAME} ("we", "us", "our"), trading as SpendZen. By creating an
          account or using the Service you enter into a binding agreement with {LEGAL_ENTITY_NAME}.
        </p>

        <h2 className="mt-6 text-xl font-semibold">2. Acceptance</h2>
        <p className="text-muted-foreground">
          By accessing or continuing to use the Service you agree to these terms. If you use the Service on behalf of an
          organisation, you confirm you have authority to bind that organisation. If you use it as an individual, you confirm you
          are of legal age in your country.
        </p>

        <h2 className="mt-6 text-xl font-semibold">3. The Service</h2>
        <p className="text-muted-foreground">
          SpendZen is a subscription spend management tool for households and businesses. You manually record your recurring
          subscriptions and we provide dashboards, renewal reminders, spend insights, approvals, and reporting. SpendZen does not
          connect to your bank account and is not a financial advisor.
        </p>

        <h2 className="mt-6 text-xl font-semibold">4. Your account</h2>
        <p className="text-muted-foreground">
          You must provide accurate information and keep it up to date. You are responsible for keeping your credentials
          confidential and for all activity in your workspaces.
        </p>

        <h2 className="mt-6 text-xl font-semibold">5. Acceptable use</h2>
        <p className="text-muted-foreground">You must not misuse the Service. In particular, you must not:</p>
        <ul className="mt-2 list-disc pl-6 text-muted-foreground space-y-1">
          <li>use the Service for any unlawful, fraudulent, or deceptive purpose, including spam;</li>
          <li>infringe the intellectual property or privacy rights of others;</li>
          <li>upload malware, probe, scan, scrape, or otherwise interfere with the security or integrity of the Service;</li>
          <li>reverse engineer, resell, redistribute, or circumvent technical limits or plan entitlements.</li>
        </ul>

        <h2 className="mt-6 text-xl font-semibold">6. Licence and intellectual property</h2>
        <p className="text-muted-foreground">
          We grant you a limited, non-exclusive, non-transferable right to use the Service within the plan you have selected.
          {" "}{LEGAL_ENTITY_NAME} retains all right, title, and interest in and to the Service, including its software, design,
          documentation, trademarks, and branding. No rights are granted other than those expressly stated here.
        </p>
        <p className="mt-2 text-muted-foreground">
          You retain ownership of the data and content you enter. You grant us a limited licence to host and process that content
          solely to provide the Service to you.
        </p>

        <h2 className="mt-6 text-xl font-semibold">7. Payments, subscriptions, and Merchant of Record</h2>
        <p className="text-muted-foreground">
          Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our
          orders. Paddle provides all customer service inquiries and handles returns.
        </p>
        <p className="mt-2 text-muted-foreground">
          Payment, billing, applicable taxes, renewals, cancellation, and refund mechanics are governed by{" "}
          <a href={PADDLE_BUYER_TERMS_URL} className="text-primary underline" target="_blank" rel="noreferrer">
            Paddle's Buyer Terms
          </a>
          . Paid plans renew automatically for the interval you selected (monthly or annual) until cancelled; lifetime plans are a
          one-time payment. Recurring plans include a 14-day free trial unless stated otherwise, and you can cancel at any time
          before the trial ends. Metered (pay as you go) plans are billed based on the units you track in the billing period.
          See our <Link to="/refunds" className="text-primary underline">Refund Policy</Link>.
        </p>
        <p className="mt-2 text-muted-foreground">
          If a payment fails, we allow a short grace period. If payment still fails, the workspace returns to the Free plan and
          data above the Free limits becomes read-only.
        </p>

        <h2 className="mt-6 text-xl font-semibold">8. Service level</h2>
        <p className="text-muted-foreground">
          We work to keep the Service available, but we do not guarantee uninterrupted or error-free performance. Features may
          change, and maintenance or third-party outages may affect availability.
        </p>

        <h2 className="mt-6 text-xl font-semibold">9. Suspension and termination</h2>
        <p className="text-muted-foreground">
          We may suspend or terminate your access to the Service, in whole or in part, if you materially breach these terms, fail
          to pay amounts due, create a security or fraud risk, or repeatedly or seriously violate our acceptable use rules. Where
          reasonable we will give you notice and an opportunity to fix the problem. You may stop using the Service and delete your
          account at any time. On termination you may export your data (JSON) for 30 days, after which it may be deleted.
        </p>

        <h2 className="mt-6 text-xl font-semibold">10. Warranties and liability</h2>
        <p className="text-muted-foreground">
          The Service is provided "as is". To the fullest extent permitted by law we disclaim all implied warranties, including
          merchantability and fitness for a particular purpose. We are not liable for indirect, consequential, or special damages,
          including loss of profits, data, or goodwill. Our aggregate liability is limited to the fees you paid in the 12 months
          before the claim. Nothing here excludes liability for fraud, death, or personal injury where that exclusion is not
          permitted by law.
        </p>

        <h2 className="mt-6 text-xl font-semibold">11. Indemnity</h2>
        <p className="text-muted-foreground">
          You will indemnify us against claims arising from your content, your unlawful use of the Service, or your breach of these
          terms.
        </p>

        <h2 className="mt-6 text-xl font-semibold">12. Changes, assignment, and force majeure</h2>
        <p className="text-muted-foreground">
          We may update these terms; material changes will be notified in-app or by email. You may not assign this agreement
          without our consent; we may assign it in connection with a merger, acquisition, or sale of assets. Neither party is
          liable for delays caused by events beyond its reasonable control.
        </p>

        <h2 className="mt-6 text-xl font-semibold">13. Governing law</h2>
        <p className="text-muted-foreground">
          These terms are governed by the laws of India, and the courts of India have exclusive jurisdiction over any dispute,
          without prejudice to mandatory consumer protections in your country of residence.
        </p>

        <h2 className="mt-6 text-xl font-semibold">14. Contact</h2>
        <p className="text-muted-foreground">
          {LEGAL_ENTITY_NAME} — questions:{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline">{SUPPORT_EMAIL}</a>. Billing and refund requests
          are handled by Paddle at <a href="https://paddle.net" className="text-primary underline" target="_blank" rel="noreferrer">paddle.net</a>{" "}
          (refund window: {REFUND_WINDOW_DAYS} days).
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}
