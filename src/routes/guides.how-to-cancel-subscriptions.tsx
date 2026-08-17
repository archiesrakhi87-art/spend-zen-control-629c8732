import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";
import { CANCELLATION_FAQ, CANCELLATION_GUIDES } from "@/lib/cancellation-guides";

const PATH = "/guides/how-to-cancel-subscriptions";
const TITLE = "How to Cancel Subscriptions (Netflix, Adobe & More) — SpendZen";
const DESCRIPTION =
  "Step-by-step cancellation instructions for Netflix, Adobe, Spotify, LinkedIn, Amazon Prime, Microsoft 365 and more — plus how to stop forgotten subscriptions coming back.";

export const Route = createFileRoute("/guides/how-to-cancel-subscriptions")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "How to Cancel Popular Subscriptions" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `${SITE_URL}${PATH}` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}${PATH}` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              headline: "How to cancel popular subscriptions",
              description: DESCRIPTION,
              mainEntityOfPage: `${SITE_URL}${PATH}`,
              publisher: { "@type": "Organization", name: "SpendZen", url: `${SITE_URL}/` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
                { "@type": "ListItem", position: 2, name: "How to cancel subscriptions", item: `${SITE_URL}${PATH}` },
              ],
            },
          ],
        }),
      },
    ],
  }),
  component: CancelGuide,
});

const FILL = ["bg-brand-orange", "bg-brand-pink", "bg-brand-violet", "bg-brand-amber"] as const;

function CancelGuide() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <article className="mx-auto max-w-4xl px-6 py-16">
        <span className="inline-flex items-center gap-2 border-2 border-ink bg-brand-amber px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-ink shadow-hard-sm">
          <ShieldCheck className="h-3.5 w-3.5" /> Subscription audit guide
        </span>
        <h1 className="mt-5 text-4xl font-bold text-foreground md:text-5xl">
          How to cancel popular subscriptions
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Cancelling is rarely one click. Below are the current steps for the services people most often
          want to stop, the traps that keep charges alive after you think you've cancelled, and what to do
          afterwards so a forgotten renewal never surprises you again.
        </p>

        <nav aria-label="Services covered" className="mt-8 flex flex-wrap gap-2">
          {CANCELLATION_GUIDES.map((g) => (
            <a
              key={g.slug}
              href={`#${g.slug}`}
              className="border-2 border-ink bg-card px-3 py-1 text-sm font-medium shadow-hard-sm transition-transform hover:-translate-y-0.5"
            >
              {g.name}
            </a>
          ))}
        </nav>

        <section className="mt-12 space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Cancellation steps, service by service</h2>
          {CANCELLATION_GUIDES.map((g, i) => (
            <div key={g.slug} id={g.slug} className="scroll-mt-24 border-4 border-ink bg-card p-6 shadow-hard">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`border-2 border-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-on-brand ${FILL[i % FILL.length]}`}
                >
                  {g.category}
                </span>
                <h3 className="font-display text-2xl font-bold text-foreground">{g.name}</h3>
              </div>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-muted-foreground">
                {g.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <p className="mt-4 border-l-4 border-brand-pink bg-secondary p-3 text-sm text-foreground">
                <strong>Watch out:</strong> {g.gotcha}
              </p>
              <a
                href={g.helpUrl}
                target="_blank"
                rel="noreferrer nofollow"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline"
              >
                Official {g.name} cancellation help <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="text-3xl font-bold text-foreground">After you cancel: stop the ghosts coming back</h2>
          <p className="mt-3 text-muted-foreground">
            Cancelling a handful of services is the easy part. The money usually leaks from the ones nobody
            remembers — a trial that converted, a duplicate plan a colleague bought, an annual renewal that
            lands eleven months after anyone looked at it. A short routine fixes it:
          </p>
          <ol className="mt-5 list-decimal space-y-3 pl-5 text-muted-foreground">
            <li>Search your inbox for "receipt", "your invoice", "renews on", and "payment confirmation".</li>
            <li>Check your Apple App Store and Google Play subscription lists — store-billed plans hide there.</li>
            <li>Write down every survivor with its price, billing frequency, and next renewal date.</li>
            <li>Set a reminder a few days before each renewal so cancelling is a decision, not an accident.</li>
          </ol>
          <p className="mt-4 text-muted-foreground">
            SpendZen is built for exactly step three and four — and it never asks for your bank credentials.
            You add subscriptions manually, or paste a receipt email and let it read the vendor, amount, and
            renewal date for you. Renewal and price-increase alerts do the rest.
          </p>
          <Button asChild size="lg" className="press mt-6 border-4 border-ink shadow-hard">
            <Link to="/auth" search={{ mode: "signup" } as never}>
              Track your remaining subscriptions free <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </section>

        <section className="mt-14">
          <h2 className="text-3xl font-bold text-foreground">Common questions</h2>
          <div className="mt-6 space-y-4">
            {CANCELLATION_FAQ.map((f) => (
              <div key={f.q} className="border-4 border-ink bg-card p-5 shadow-hard">
                <h3 className="font-display text-lg font-bold text-foreground">{f.q}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm text-muted-foreground">
            Steps reflect each provider's published help documentation and can change — the linked official
            help page is always the authority. See <Link to="/pricing" className="text-primary underline">SpendZen pricing</Link>{" "}
            if you want alerts on what you keep.
          </p>
        </section>
      </article>
      <SiteFooter />
    </div>
  );
}
