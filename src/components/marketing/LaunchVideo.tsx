import videoAsset from "@/assets/spendzen-launch.mp4.asset.json";
import posterAsset from "@/assets/spendzen-launch-poster.jpg.asset.json";

const EYEBROW = "Watch the 10-second tour";
const HEADING = "See SpendZen in motion";
const SUBHEAD = "A quick look at how subscriptions, renewals, and spend come together — no bank linking anywhere in sight.";

export function LaunchVideo() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div className="text-center">
        <span className="inline-flex border-2 border-ink bg-brand-amber px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-ink shadow-hard-sm">
          {EYEBROW}
        </span>
        <h2 className="mt-5 text-4xl font-bold text-foreground md:text-5xl">{HEADING}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">{SUBHEAD}</p>
      </div>

      <div className="mt-10 border-4 border-ink bg-card p-2 shadow-hard-lg transition-transform duration-300 hover:rotate-0 md:-rotate-1">
        <video
          className="aspect-video w-full border-2 border-ink bg-ink"
          src={videoAsset.url}
          poster={posterAsset.url}
          controls
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="SpendZen product launch video"
        />
      </div>
    </section>
  );
}
