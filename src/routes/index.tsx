import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Mail, Users, LineChart, Bell, Lock, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { LaunchVideo } from "@/components/marketing/LaunchVideo";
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
    <div className="min-h-screen bg-background overflow-x-hidden">
      <SiteHeader />
      <Hero />
      <LaunchVideo />
      <TrustStrip />
      <Features />
      <Modes />
      <FAQ />
      <CTA />
      <SiteFooter />
    </div>
  );
}

const SAMPLE_CARDS = [
  {
    name: "Netflix",
    price: "$15.99",
    meta: "Renews in 3 days",
    className: "top-0 right-0 rotate-6 bg-brand-pink text-on-brand animate-float-slow",
  },
  {
    name: "Adobe CC",
    price: "$52.99",
    meta: "Auto-renew on",
    className: "top-48 right-56 -rotate-3 bg-brand-amber text-ink animate-float-slower",
  },
  {
    name: "Spotify",
    price: "$9.99",
    meta: "Household plan",
    className: "bottom-0 right-4 rotate-12 bg-brand-violet text-on-brand animate-float-slow",
  },
];

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-brand-amber opacity-30 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-violet opacity-25 blur-[130px]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:py-24 lg:grid-cols-12">
        <div className="animate-rise space-y-7 lg:col-span-7 lg:-rotate-1">
          <span className="inline-flex items-center gap-2 border-2 border-ink bg-brand-violet px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-on-brand shadow-hard-sm">
            <ShieldCheck className="h-3.5 w-3.5" /> No bank linking, ever
          </span>
          <h1 className="text-5xl font-bold leading-[0.95] text-foreground md:text-7xl">
            Every sub.
            <br />
            Every renewal.{" "}
            <span className="text-brand-pink underline decoration-brand-orange/40 decoration-8 underline-offset-4">
              Without
            </span>{" "}
            your bank.
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground md:text-xl">
            Most subscription trackers force you to hand over bank credentials to a third party.
            SpendZen doesn't. Track SaaS, streaming, cloud, and household services with quick manual entry
            — you decide what's shared.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button asChild size="lg" className="press border-4 border-ink text-base shadow-hard">
              <Link to="/auth" search={{ mode: "signup" } as never}>
                Start free — no card required <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="press border-4 border-ink bg-card text-base shadow-hard"
            >
              <Link to="/pricing">See pricing</Link>
            </Button>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Free forever for 5 subscriptions · 14-day trial on paid plans · Plus $3.59/mo · Business $13.50/mo
          </p>
        </div>

        <div aria-hidden="true" className="relative hidden h-[560px] lg:col-span-5 lg:block">
          {SAMPLE_CARDS.map((card) => (
            <div
              key={card.name}
              className={`absolute flex h-72 w-60 flex-col border-4 border-ink p-6 shadow-hard-lg transition-transform duration-300 hover:rotate-0 ${card.className}`}
            >
              <span className="mb-4 h-11 w-11 rounded-lg bg-background/25" />
              <span className="text-xs font-bold uppercase tracking-widest opacity-80">{card.name}</span>
              <span className="font-display text-4xl font-bold">{card.price}</span>
              <span className="mt-auto text-[10px] font-bold uppercase tracking-widest">{card.meta}</span>
            </div>
          ))}
        </div>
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
    <>
      <div className="my-10 rotate-1 overflow-hidden border-y-4 border-brand-orange bg-ink py-4">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-2xl font-bold uppercase text-background">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 gap-10" aria-hidden={dup === 1}>
              <span>No bank access needed</span>
              <span className="text-brand-amber">◆</span>
              <span>Row-level security</span>
              <span className="text-brand-pink">◆</span>
              <span>You own your data</span>
              <span className="text-brand-violet">◆</span>
            </div>
          ))}
        </div>
      </div>
      <section className="mx-auto grid max-w-6xl gap-6 px-6 py-6 md:grid-cols-3">
        <h2 className="sr-only">Why SpendZen is different</h2>
        {items.map(({ icon: Icon, title, desc }, i) => (
          <div
            key={title}
            className={`flex gap-4 border-4 border-ink bg-card p-5 shadow-hard transition-transform duration-300 hover:rotate-0 ${
              i === 1 ? "md:-rotate-1" : i === 0 ? "md:rotate-1" : "md:rotate-2"
            }`}
          >
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center border-2 border-ink ${
                i === 0 ? "bg-brand-orange" : i === 1 ? "bg-brand-pink" : "bg-brand-violet"
              } text-on-brand`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display font-bold text-foreground">{title}</div>
              <div className="text-sm text-muted-foreground">{desc}</div>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function Features() {
  const features = [
    {
      icon: LineChart,
      title: "See exactly where your money goes",
      desc: "Monthly and annual spend, category breakdowns, and duplicate detection — without a spreadsheet.",
      color: "bg-brand-orange",
    },
    {
      icon: Bell,
      title: "Renewal alerts on your terms",
      desc: "Get notified before renewals and when prices rise. Configure the thresholds that matter.",
      color: "bg-brand-pink",
    },
    {
      icon: Users,
      title: "Built for teams and households",
      desc: "One login, switch between a business workspace and a personal one. Invite members with roles.",
      color: "bg-brand-violet",
    },
  ];
  return (
    <section className="mx-auto max-w-6xl px-6 py-20">
      <div className="text-center mb-12">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground">
          A loud, clear command center for recurring spend
        </h2>
        <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
          Everything you need to stop losing money to forgotten subscriptions — nothing you don't.
        </p>
      </div>
      <div className="grid gap-8 md:grid-cols-3">
        {features.map(({ icon: Icon, title, desc, color }, i) => (
          <div
            key={title}
            className={`border-4 border-ink bg-card p-7 shadow-hard-lg transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 ${
              i === 1 ? "md:-rotate-2 md:scale-105" : i === 0 ? "md:rotate-1" : "md:rotate-2"
            }`}
          >
            <span
              className={`mb-5 grid h-12 w-12 place-items-center border-2 border-ink ${color} text-on-brand`}
            >
              <Icon className="h-6 w-6" />
            </span>
            <h3 className="font-display text-xl font-bold text-foreground">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
          </div>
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
      fill: "bg-brand-violet text-on-brand",
      tilt: "md:-rotate-1",
    },
    {
      title: "Personal & Household",
      bullets: ["Invite family members", "Household-wide renewal calendar", "Per-member spend breakdown"],
      fill: "bg-brand-orange text-on-brand",
      tilt: "md:rotate-1",
    },
  ];
  return (
    <section className="border-y-4 border-ink bg-secondary">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-4xl md:text-5xl font-bold text-center text-foreground mb-12">
          One engine, two experiences
        </h2>
        <div className="grid gap-8 md:grid-cols-2">
        {modes.map((m) => (
          <div
            key={m.title}
            className={`border-4 border-ink p-8 shadow-hard-lg transition-transform duration-300 hover:rotate-0 ${m.fill} ${m.tilt}`}
          >
            <div className="text-xs uppercase tracking-widest font-bold opacity-80">{m.title} mode</div>
            <h3 className="mt-2 font-display text-3xl font-bold">{m.title}</h3>
            <ul className="mt-5 space-y-3 text-base font-medium">
              {m.bullets.map((b) => (
                <li key={b} className="flex gap-2">
                  <Check className="h-5 w-5 mt-0.5 shrink-0" /> {b}
                </li>
              ))}
            </ul>
          </div>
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
      <h2 className="text-4xl font-bold text-center text-foreground">Frequently asked</h2>
      <div className="mt-10 space-y-5">
        {items.map((i, idx) => (
          <div
            key={i.q}
            className={`border-4 border-ink bg-card p-6 shadow-hard transition-transform duration-300 hover:rotate-0 ${
              idx % 2 === 0 ? "md:-rotate-1" : "md:rotate-1"
            }`}
          >
            <h3 className="font-display text-lg font-bold text-foreground">{i.q}</h3>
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
      <div className="border-4 border-ink bg-linear-to-br from-brand-orange via-brand-pink to-brand-violet p-10 text-center text-on-brand shadow-hard-lg">
        <h2 className="text-4xl font-bold">Take back control of recurring spend</h2>
        <p className="mt-3 opacity-90 max-w-xl mx-auto">
          Start free for 14 days — no card required. Upgrade when you need more seats, insights, or workflows.
        </p>
        <Button asChild size="lg" className="press mt-7 border-4 border-ink bg-card text-foreground shadow-hard hover:bg-card">
          <Link to="/auth" search={{ mode: "signup" } as never}>
            Create your workspace <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
