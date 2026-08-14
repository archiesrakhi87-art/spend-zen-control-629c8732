import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Mail, Users, LineChart, Bell, Lock, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SpendZen — Track Subscriptions, No Bank Linking" },
      {
        name: "description",
        content:
          "Track subscriptions for your team or household without ever connecting your bank. Manual entry or optional email scanning — you stay in control.",
      },
      { property: "og:title", content: "SpendZen — Track Subscriptions, No Bank Linking" },
      {
        property: "og:description",
        content: "Take control of SaaS, streaming, and household subscriptions — without connecting your bank.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${SITE_URL}/#organization`,
              name: "SpendZen",
              url: `${SITE_URL}/`,
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              name: "SpendZen",
              url: `${SITE_URL}/`,
              publisher: { "@id": `${SITE_URL}/#organization` },
            },
          ],
        }),
      },
    ],
  }),
  component: Landing,
});


function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <Hero />
      <TrustStrip />
      <Features />
      <Modes />
      <FAQ />
      <CTA />
      <SiteFooter />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
      <div className="relative mx-auto max-w-6xl px-6 py-20 md:py-28 text-center">
        <Badge variant="secondary" className="mb-6 gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" /> No bank account linking, ever
        </Badge>
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight text-foreground">
          Every subscription. Every renewal.
          <br />
          <span className="text-primary">Without linking your bank.</span>
        </h1>
        <p className="mt-6 max-w-2xl mx-auto text-lg text-muted-foreground">
          Most subscription trackers force you to hand over bank credentials to a third party.
          SpendZen doesn't. Track SaaS, streaming, cloud, and household services with quick manual entry
          — you decide what's shared.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth" search={{ mode: "signup" } as never}>
              Start free — no card required <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/pricing">See pricing</Link>
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Free forever for 5 subscriptions · 14-day trial on paid plans · Plus $3.59/mo · Business $13.50/mo
        </p>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    { icon: Lock, title: "No bank linking", desc: "We never ask for or store bank credentials." },
    { icon: ShieldCheck, title: "Row-level security", desc: "Your workspace data is isolated at the database." },
    { icon: Mail, title: "You own your data", desc: "Export or delete everything, anytime." },
  ];
  return (
    <section className="border-y border-border/60 bg-muted/30">
      <div className="mx-auto max-w-6xl px-6 py-10 grid gap-6 md:grid-cols-3">
        <h2 className="sr-only">Why SpendZen is different</h2>
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary shrink-0">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <div className="font-medium text-foreground">{title}</div>
              <div className="text-sm text-muted-foreground">{desc}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      icon: LineChart,
      title: "See exactly where your money goes",
      desc: "Monthly and annual spend, category breakdowns, and duplicate detection — without a spreadsheet.",
    },
    {
      icon: Bell,
      title: "Renewal alerts on your terms",
      desc: "Get notified before renewals and when prices rise. Configure the thresholds that matter.",
    },
    {
      icon: Users,
      title: "Built for teams and households",
      desc: "One login, switch between a business workspace and a personal one. Invite members with roles.",
    },
  ];
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-semibold text-foreground">A calm command center for recurring spend</h2>
        <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
          Everything you need to stop losing money to forgotten subscriptions — nothing you don't.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {features.map(({ icon: Icon, title, desc }) => (
          <Card key={title}>
            <CardContent className="pt-6">
              <span className="grid h-10 w-10 place-items-center rounded-md bg-accent/10 text-accent mb-4">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function Modes() {
  const modes = [
    {
      title: "Business",
      bullets: ["Team roles & permissions", "Approval workflows (Growth)", "Cost allocation & CSV export"],
    },
    {
      title: "Personal & Household",
      bullets: ["Invite family members", "Household-wide renewal calendar", "Per-member spend breakdown"],
    },
  ];
  return (
    <section className="bg-muted/30 border-y border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl md:text-4xl font-semibold text-center text-foreground mb-12">
          One engine, two experiences
        </h2>
        <div className="grid gap-8 md:grid-cols-2">
        {modes.map((m) => (
          <Card key={m.title}>
            <CardContent className="pt-6">
              <div className="text-sm uppercase tracking-wide text-primary font-medium">{m.title} mode</div>
              <h3 className="mt-2 text-2xl font-semibold text-foreground">{m.title}</h3>
              <ul className="mt-4 space-y-2 text-sm">
                {m.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <Check className="h-4 w-4 text-accent mt-0.5" /> {b}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const items = [
    {
      q: "Do I really not need to connect my bank?",
      a: "Correct. SpendZen never asks for banking credentials. You add subscriptions manually — email-receipt scanning is optional and coming soon.",
    },
    {
      q: "How is my data stored?",
      a: "Data is encrypted in transit and at rest. Every table has row-level security so members only see rows for workspaces they belong to.",
    },
    {
      q: "Can I switch between personal and business?",
      a: "Yes. One login can hold both a personal workspace and a business workspace, with a switcher in the sidebar.",
    },
    {
      q: "What happens if I hit the free limit?",
      a: "You'll see a friendly prompt to upgrade — never a hard lock on data you already added.",
    },
  ];
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <h2 className="text-3xl font-semibold text-center text-foreground">Frequently asked</h2>
      <div className="mt-10 space-y-6">
        {items.map((i) => (
          <div key={i.q} className="border-b border-border/60 pb-6">
            <h3 className="font-medium text-foreground">{i.q}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{i.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="mx-auto max-w-4xl px-6 pb-20">
      <div className="rounded-2xl bg-primary text-primary-foreground p-10 text-center">
        <h2 className="text-3xl font-semibold">Take back control of recurring spend</h2>
        <p className="mt-3 opacity-80 max-w-xl mx-auto">
          Start free for 14 days — no card required. Upgrade when you need more seats, insights, or workflows.
        </p>
        <Button asChild size="lg" variant="secondary" className="mt-6">
          <Link to="/auth" search={{ mode: "signup" } as never}>
            Create your workspace <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
