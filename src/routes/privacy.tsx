import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — SpendZen" },
      { name: "description", content: "How SpendZen collects, uses, and protects your subscription data." },
      { property: "og:title", content: "SpendZen Privacy Policy" },
      { property: "og:description", content: "How SpendZen collects, uses, and protects your data." },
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
      <article className="mx-auto max-w-3xl px-6 py-16 prose prose-slate">
        <div className="rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-foreground mb-8">
          <strong>Starter copy.</strong> This is a plain-language starting point maintained by the app owner. Have a lawyer review before real launch.
        </div>
        <h1 className="text-3xl font-semibold">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>

        <h2 className="mt-8 text-xl font-semibold">What we collect</h2>
        <p className="text-muted-foreground">
          Account information (name, email), subscription entries you add manually (vendor, cost, cycle, category, notes),
          workspace membership, and basic activity logs used for security and audit.
        </p>

        <h2 className="mt-6 text-xl font-semibold">What we don't collect</h2>
        <p className="text-muted-foreground">
          We do not connect to your bank or store banking credentials. We never request or hold payment card numbers directly — all
          billing is processed by Stripe.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Optional email-receipt scanning</h2>
        <p className="text-muted-foreground">
          If you choose to enable email scanning in the future, we will request read-only scopes via OAuth, store encrypted refresh
          tokens, and allow one-click revocation from Settings. This feature is disabled today.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Payment data</h2>
        <p className="text-muted-foreground">
          Card details are entered into Stripe directly and never touch our servers. We only store Stripe customer and subscription identifiers.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Retention and deletion</h2>
        <p className="text-muted-foreground">
          You can export your data (JSON) or delete your account at any time from Settings. Deletions remove your account membership
          and personal data within 30 days, subject to legal retention requirements.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Security</h2>
        <p className="text-muted-foreground">
          Data is encrypted in transit (TLS 1.2+) and at rest (AES-256). Row-level security policies isolate workspace data.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Contact</h2>
        <p className="text-muted-foreground">
          Privacy requests: <a href="mailto:privacy@spendzen.app" className="text-primary underline">privacy@spendzen.app</a>.
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}