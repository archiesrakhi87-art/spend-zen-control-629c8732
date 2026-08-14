import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — SpendZen" },
      { name: "description", content: "The terms that govern your use of SpendZen." },
      { property: "og:title", content: "SpendZen Terms of Service" },
      { property: "og:description", content: "The terms that govern your use of SpendZen." },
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
        <div className="rounded-md border border-accent/30 bg-accent/5 p-4 text-sm text-foreground mb-8">
          <strong>Starter copy.</strong> This is a plain-language starting point maintained by the app owner. Have a lawyer review before real launch.
        </div>
        <h1 className="text-3xl font-semibold">Terms of Service</h1>
        <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>

        <h2 className="mt-8 text-xl font-semibold">Your account</h2>
        <p className="text-muted-foreground">
          You are responsible for keeping your login credentials safe and for activity that happens in your workspaces.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Acceptable use</h2>
        <p className="text-muted-foreground">
          Don't misuse the service, attempt to break its security, or use it to violate anyone's rights or the law.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Billing</h2>
        <p className="text-muted-foreground">
          Paid plans are billed monthly or annually through Stripe. You can upgrade, downgrade, or cancel at any time.
          Failed payments trigger a short grace period; if payment still fails, the workspace automatically returns to the Free plan.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Data ownership</h2>
        <p className="text-muted-foreground">
          Your data is yours. Export it in JSON at any time; delete your account to remove it.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Disclaimer</h2>
        <p className="text-muted-foreground">
          The service is provided "as is." SpendZen is not a financial advisor and the app does not access your bank accounts.
        </p>

        <h2 className="mt-6 text-xl font-semibold">Contact</h2>
        <p className="text-muted-foreground">
          Questions: <a href="mailto:hello@spendzen.app" className="text-primary underline">hello@spendzen.app</a>.
        </p>
      </article>
      <SiteFooter />
    </div>
  );
}