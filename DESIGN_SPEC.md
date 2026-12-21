# Vunilow SMP — design spec (v2, de-slopped)

Owner of this file: Lead. Everyone reads it before touching a file.

## The premise

The site is a **server front page**, not a SaaS landing page. The thing a
Minecraft player actually wants from `vunilowsmp.net` is: what is this world,
what does it cost me to try, and what is the address. Everything on the page
serves those three questions and nothing else.

The design language is taken from inside the game and from printed matter:
a server-list card, a rulebook, a facts ledger, numbered instructions. Not
from a component library.

## What v1 got wrong (do not bring it back)

These were the tells that made the page read as machine-made:

1. **Eyebrow labels** above every heading ("What you get", "How to join",
   "Watch", "FAQ"). Nobody hand-writes a label that repeats the heading.
2. **Gradient text** on half the headings, and a different gradient on the hero.
3. **Glow blobs, pixel confetti, and a grid-line background** behind the hero.
   Decoration that does not describe anything.
4. **A marquee ticker** of feature chips scrolling under the hero.
5. **A six-card symmetric bento** where every card had an icon, a tag, and a
   two-line blurb. Interchangeable boxes, no hierarchy.
6. **Mock product UI** (fake shop listings, a fake voice waveform) standing in
   for real information.
7. **Copy that sounds like a pitch deck**: "A survival world with an economy
   that matters", "built to last", "The world is already running",
   "Questions, answered". Rhythm over content. Em dashes everywhere.
8. **Three identical step cards** and **three identical edition cards**, so the
   page had no shape.

## Rules for v2

- One idea per section, and the section is allowed to be a different shape from
  its neighbour. Asymmetry is required, not optional: the hero is 7/5 columns,
  the world section is prose + ledger, the rules section is a list.
- No eyebrow text. Headings stand alone.
- No gradient text. One accent colour, used on at most three elements per
  screen. Colour is a signal, not wallpaper.
- No decorative blobs, confetti, or background grids. Texture may only come
  from the real 16×16 blocks in `assets/img/tex-*.png`, at ≤ 6% opacity, and
  only on a section that needs separating.
- Every number on the page must be checkable. Unknown stays unknown: the player
  count renders as `—` until the status call returns, and never as a guess.
- Copy is concrete and declarative. Short sentences. No "not X, but Y". No
  em dashes. No rhetorical questions in headings.
- Motion is one thing: content fades up 12px once as it enters, 420ms. Nothing
  loops, nothing parallaxes, nothing follows the cursor.

## Tokens (`css/theme.css`, owner Nova)

Keep every existing token name so `scripts/verify.mjs` and old references do
not break, but re-tune the values:

```
--bg #0a0810   --bg-elev #0d0a15   --surface #120e1c   --surface-2 #171227
--line rgba(255,255,255,.09)       --line-strong rgba(255,255,255,.18)
--text #f2eefb  --muted #a49db8   --dim #7b7490
--violet #8b5cf6  --violet-deep #6d28d9  --amethyst #b98cf5  --lilac #e7dbff
--green #4ade80  --red #f87171  --amber #fbbf24
--grad-brand: linear-gradient(180deg, #ffffff, #cbb6f7)   /* used once, hero only */
--radius 14px  --shadow-card  --shadow-glow (much weaker than v1)
--font-display "Sora"  --font-body "Instrument Sans"  --font-mono "JetBrains Mono"
--container 1180px  --gutter  --section-y  --header-h  --ease
```

Type scale is fixed, no in-between sizes: 12 / 13 / 15 / 17 / 20 / 26 / 34 /
46 / 64 (clamped). Display sizes use `-0.03em` tracking. Mono is only for
addresses, commands, counts and rule numbers.

## Class contract

**theme.css (Nova)** — reset, tokens, type, `.container`, `.section`,
`.section--alt`, `.section-head`, `.section-head--split`, `.section-title`,
`.section-lead`, `.prose`, `.mono`, `.muted`, `.sr-only`, `.icon`,
`.svg-sprite`, `.skip-link`, `.site-header`, `.header-inner`, `.brand`,
`.brand-mark`, `.brand-name`, `.brand-suffix`, `.nav`, `.nav-list`,
`.nav-link`, `.nav-toggle`, `.nav-foot`, `.header-actions`, `.status-pill`,
`.status-dot`, `.status-text`, `.btn`, `.btn--primary`, `.btn--ghost`,
`.btn--sm`, `.toast`, `.reveal`, `.site-footer`, `.footer-inner`,
`.footer-brand`, `.footer-line`, `.footer-links`, `.footer-legal`.

**sections.css (Forge)** — `.hero`, `.hero-inner`, `.hero-main`, `.hero-side`,
`.hero-title`, `.hero-word`, `.hero-suffix`, `.hero-dek`, `.hero-meta`,
`.hero-side-note`, `.address-plate`, `.edition-switch`, `.edition-btn`,
`.address-field`, `.address-label`, `.address-value`, `.address-note`,
`.copy-btn`, `.copy-btn-text`, `.server-card`, `.server-card-top`,
`.server-icon`, `.server-id`, `.server-name`, `.server-motd`,
`.server-card-mid`, `.server-ping`, `.server-players`,
`.server-players-sep`, `.server-players-max`, `.server-card-foot`,
`.server-version`, `.server-state`, `.world-grid`, `.ledger`, `.ledger-row`,
`.ledger-key`, `.ledger-val`, `.voice-note`, `.voice-note-title`, `.steps`,
`.step`, `.step-num`, `.step-body`, `.step-title`, `.cmd`, `.editions`,
`.edition`, `.edition-name`, `.edition-addr`, `.edition-port`,
`.edition-hint`, `.rules`, `.rules-count`, `.tabs`, `.tab`, `.tab-count`,
`.tab-panel`, `.rule-list`, `.rule`, `.rule-num`, `.rule-text`, `.rule-note`,
`.verity`, `.verity-copy`, `.pack-card`, `.pack-thumb`, `.pack-meta`,
`.pack-name`, `.pack-size`, `.pack-note`, `.pack-btn`, `.watch`, `.watch-row`,
`.watch-icon`, `.watch-name`, `.watch-handle`, `.watch-go`, `.faq-wrap`,
`.faq`, `.faq-item`, `.faq-q`, `.faq-a`, `.closing`, `.closing-inner`,
`.closing-title`, `.closing-dek`, `.closing-actions`, `.closing-note`.

`js/main.js` (Pixel) owns behaviour only, via these hooks:
`[data-toast]`, `[data-copy]` (reads its own `data-copy` attribute; when the
page has a `.copy-btn-text` inside the clicked button, switch it to "Copied"
for 2s), `[data-edition]` + `[data-address]` + `[data-address-note]` +
`[data-copy]` (edition buttons set the address text to `vunilowsmp.net` for
Java or `vunilowsmp.net:25565` for Bedrock, update the note, and update the
hero copy button's `data-copy`), `[data-nav-toggle]`, `[data-status]` and its
children `[data-status-players]`, `[data-status-version]`,
`[data-status-state]`, `[data-status-ping]`; the header pill
`[data-status-pill]` (state attribute `data-state` = loading|online|offline|
error) and `[data-status-pill-text]`; `.tab[role=tab]`; `.reveal`.

Reveal contract: `.reveal` is fully visible by default. Only under
`html:not(.no-js)` do revealed elements start at `opacity: 0` /
`translateY(12px)`, and `main.js` adds `.is-visible` when they intersect.
If IntersectionObserver is missing, add `.is-visible` to all of them.

## Budgets

`index.html` ≤ 70 KB · `theme.css` ≤ 32 KB · `sections.css` ≤ 40 KB ·
`main.js` ≤ 16 KB · fonts ≤ 200 KB · no remote requests of any kind.

## Content rules (non-negotiable)

- Never invent a Discord invite URL. In-game `/discord` is the only path.
- Never invent player counts, dates, season end dates, or world stats.
- Java `vunilowsmp.net`, Bedrock `vunilowsmp.net:25565`.
- 20 server rules, 10 chat rules, verbatim from the list.
- Voice is Simple Voice Chat, optional, Java only. Bedrock plays without it.
- Resource pack is `assets/downloads/vunilow-verity-pack.zip`, ~2.4 MB.
