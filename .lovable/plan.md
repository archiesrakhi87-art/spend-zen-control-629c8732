# SpendZen visual refresh — Sunset Maximalist Grid

Turn the current navy/white SaaS look into a colorful, artistic, Gen-Z leaning
neo-brutalist style, using the direction you picked.

## Locked design decisions

- Palette: Sunset Blaze — orange `#ff6b35`, amber `#f7931e`, pink `#e84393`, violet `#6c5ce7`, warm off-white page background, hard black outlines.
- Type: Space Grotesk for headings, DM Sans for body (loaded via a `<link>` in the root route).
- Layout: broken grid — rotated, overlapping cards with hard offset shadows.

## What changes

**Design tokens (src/styles.css)**
- Replace the blue token set with the sunset palette in both light and dark mode, add accent tokens (`--brand-orange/amber/pink/violet`), a hard-shadow token, and font tokens.
- Add keyframes/utilities: marquee, slow float, gradient drift, scroll-style fade-up, hover lift.
- Everything stays token-based — no hardcoded hex in components.

**Landing page (src/routes/index.tsx)**
- Hero: uppercase eyebrow chip, oversized Space Grotesk headline with colored keyword, orange CTA with hard shadow and press-in hover, social-proof pill.
- Right side: rotated stack of three sample subscription cards (pink / amber / violet), floating gently, straightening on hover.
- Overlapping three-card row for Free / Plus / Business with rotation, offset colored shadows and a "Most popular" tag on Plus — prices stay exactly as they are today.
- Full-width tilted black marquee band for the trust points ("No bank linking", "Row-level security", "You own your data").
- Features, modes and FAQ sections restyled as bordered blocks with scroll-reveal fade-ups; content unchanged.
- Closing CTA becomes a bold gradient block.

**Shared marketing chrome**
- `SiteHeader`, `SiteFooter`, `PlanCard`, and the pricing page get the same border/shadow/type treatment so the site is consistent.

**App shell**
- Sidebar, buttons, badges and cards pick up the new tokens automatically; I'll adjust the sidebar tokens so the dark rail reads well against the warm palette.

## Notes

- Copy, pricing numbers, routes and all business logic stay untouched — this is purely presentation.
- Animations respect `prefers-reduced-motion`.
- Contrast checked for text on orange/pink/violet fills in light and dark mode.
