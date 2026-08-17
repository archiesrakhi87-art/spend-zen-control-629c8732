# Add the product launch video to the landing page

Your 10-second, 720p launch video gets its own section on the landing page, styled to match the current Sunset Blaze neo-brutalist look.

## Where it goes

Between the hero and the trust marquee — the first thing people see after the headline, before scrolling into features.

## What it looks like

- A framed video block: thick black border, hard offset shadow, slight tilt that straightens on hover, matching the rest of the page.
- Short uppercase eyebrow ("Watch the 60-second tour" style label) and a heading above the frame.
- Plays inline with visible controls, 16:9 aspect, poster frame so nothing flashes on load.
- Autoplays muted and loops (it's 10 seconds, no narration needed); users can unmute via controls. Autoplay is skipped for anyone with reduced-motion enabled.
- Mobile: full-width, no tilt, controls stay reachable.

## Technical notes

- The video is uploaded to the Lovable CDN as an asset pointer (`src/assets/spendzen-launch-video.mp4.asset.json`), so the 2.4 MB binary stays out of the repo.
- A poster image is generated from the first frame and uploaded the same way.
- New `LaunchVideo` section component under `src/components/marketing/`, rendered from `src/routes/index.tsx`.
- `preload="metadata"`, `playsInline`, and `aria-label` set for performance and accessibility.
- No copy, pricing, routing, or business logic changes.
