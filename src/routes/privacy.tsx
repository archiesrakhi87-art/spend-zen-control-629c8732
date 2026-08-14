import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";
import { LEGAL_ENTITY_NAME, PRIVACY_EMAIL } from "@/lib/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Notice — SpendZen" },
      { name: "description", content: "How Subscription Tracker (SpendZen) collects, uses, shares, and protects your personal data." },
      { property: "og:title", content: "SpendZen Privacy Notice" },
      { property: "og:description", content: "How Subscription Tracker (SpendZen) collects, uses, and protects your data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE_URL}/privacy` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/privacy` }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <article className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold">Privacy Notice</h1>
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>

        <h2 className="mt-8 text-xl font-semibold">1. Who we are</h2>
        <p className="text-muted-foreground">
          {LEGAL_ENTITY_NAME}, trading as SpendZen, is the data controller for the personal data described in this notice. We
          decide why and how your personal data is processed when you use SpendZen. Contact:{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="text-primary underline">{PRIVACY_EMAIL}</a>.
        </p>
        <p className="mt-2 text-muted-foreground">
          For purchases, our reseller Paddle.com is the Merchant of Record and acts as an independent controller of your payment
          and billing data.
        </p>

        <h2 className="mt-6 text-xl font-semibold">2. Data we collect, why, and our legal basis</h2>
        <div className="mt-3 space-y-3 text-muted-foreground">
          <p><strong className="text-foreground">Account data</strong> (name, email, password hash or OAuth identifier, workspace and role) — to create your account, authenticate you, and provide the Service. Legal basis: performance of a contract.</p>
          <p><strong className="text-foreground">Subscription records you enter</strong> (vendor, cost, billing cycle, renewal date, category, notes, cost allocation) — to deliver dashboards, reminders, and reporting. Legal basis: performance of a contract.</p>
          <p><strong className="text-foreground">Workspace and membership data</strong> (invitations, approvals, audit log entries) — to run collaboration and approval features and to keep an audit trail. Legal basis: performance of a contract and legitimate interests in accountability.</p>
          <p><strong className="text-foreground">Usage, device, and log data</strong> (IP address, browser/device identifiers, pages viewed, error logs) — for security, fraud prevention, debugging, and product improvement. Legal basis: legitimate interests.</p>
          <p><strong className="text-foreground">Support messages</strong> — to answer your questions. Legal basis: legitimate interests / contract.</p>
          <p><strong className="text-foreground">Billing identifiers</strong> (customer, subscription, and transaction IDs returned by Paddle, plan and entitlement status) — to apply the plan you purchased. Legal basis: performance of a contract and legal obligation. We never receive or store your card number.</p>
          <p><strong className="text-foreground">Marketing communications</strong>, if you opt in — Legal basis: consent, withdrawable at any time.</p>
        </div>

        <h2 className="mt-6 text-xl font-semibold">3. What we do not collect</h2>
        <p className="text-muted-foreground">
          We do not connect to your bank and never hold banking credentials or card numbers. Optional email-receipt scanning is not
          enabled today; if we launch it, we will request read-only OAuth scopes, store tokens encrypted, and let you revoke access
          in Settings.
        </p>

        <h2 className="mt-6 text-xl font-semibold">4. Who we share data with</h2>
        <ul className="mt-2 list-disc pl-6 text-muted-foreground space-y-1">
          <li><strong className="text-foreground">Paddle.com</strong> — our Merchant of Record, for the sale of our products, checkout, subscription management, payments, invoicing, tax compliance, and refunds.</li>
          <li><strong className="text-foreground">Service providers / subprocessors</strong> — cloud hosting and database (Supabase), application hosting and CDN, error monitoring, and email delivery, acting on our instructions.</li>
          <li><strong className="text-foreground">Professional advisers</strong> — legal, accounting, and audit advisers where necessary.</li>
          <li><strong className="text-foreground">Authorities</strong> — where required by law or to establish, exercise, or defend legal claims.</li>
        </ul>
        <p className="mt-2 text-muted-foreground">We do not sell your personal data.</p>

        <h2 className="mt-6 text-xl font-semibold">5. International transfers</h2>
        <p className="text-muted-foreground">
          Your data may be processed outside your country, including outside the UK/EEA. Where that happens we rely on appropriate
          safeguards such as adequacy decisions or Standard Contractual Clauses with our providers.
        </p>

        <h2 className="mt-6 text-xl font-semibold">6. Retention</h2>
        <p className="text-muted-foreground">
          We keep account and subscription data while your account is active. After deletion, personal data is removed or
          anonymised within 30 days, except records we must keep for legal, tax, or accounting purposes (typically up to 7 years)
          and security logs kept for up to 12 months.
        </p>

        <h2 className="mt-6 text-xl font-semibold">7. Your rights</h2>
        <p className="text-muted-foreground">
          Subject to applicable law you may request access, rectification, erasure, restriction, portability, object to processing
          based on legitimate interests, and withdraw consent at any time. You can export your data (JSON) or delete your account
          from Settings, or email <a href={`mailto:${PRIVACY_EMAIL}`} className="text-primary underline">{PRIVACY_EMAIL}</a>. We
          respond within one month. If you are in the UK/EEA you may also complain to your local supervisory authority; in India
          you may contact our grievance contact at the same address.
        </p>

        <h2 className="mt-6 text-xl font-semibold">8. Security</h2>
        <p className="text-muted-foreground">
          We apply appropriate technical and organisational measures: encryption in transit (TLS 1.2+) and at rest (AES-256),
          row-level security policies isolating workspace data, role-based access control, and least-privilege access for staff.
        </p>

        <h2 className="mt-6 text-xl font-semibold">9. Cookies</h2>
        <p className="text-muted-foreground">
          We use strictly necessary cookies and local storage for authentication, session security, and remembering your workspace.
          Checkout pages may set cookies from Paddle to process your order. We do not use advertising cookies. You can clear or
          block cookies in your browser, though sign-in will not work without the essential ones.
        </p>

        <h2 className="mt-6 text-xl font-semibold">10. Changes and contact</h2>
        <p className="text-muted-foreground">
          We will post updates to this notice here and notify you of material changes. Questions: {LEGAL_ENTITY_NAME},{" "}
          <a href={`mailto:${PRIVACY_EMAIL}`} className="text-primary underline">{PRIVACY_EMAIL}</a>.
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}
