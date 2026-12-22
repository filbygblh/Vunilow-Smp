# Vunilow SMP — design spec (v3, rebuilt)

Owner of this file: Lead. Everyone reads it before touching a file.

## The premise

The site is a **server front page**, not a SaaS landing page. The thing a
Minecraft player actually wants from `vunilowsmp.net` is: what is this world,
what does it cost me to try, and what is the address. Everything on the page
serves those three questions and nothing else.

The design language is taken from inside the game and from printed matter:
a server-list card, a rulebook, a facts ledger, numbered instructions. Not
from a component library.

## What earlier versions got wrong (do not bring it back)

v1 was the machine-made tell: eyebrow labels above every heading, gradient
text, glow blobs, pixel confetti, a grid-line hero background.

v2 fixed the copy and tokens but kept the same page architecture and added no
real visual anchor. The owner rejected it; v2's "polish" was not enough.

**v3 is a rebuild**: new page structure, a real hero figure, and tighter
section rhythm.

## Page architecture (v3)

Header `.site-header`:
- `.brand` with `brand-mark` sprite + `Vunilow` + `.brand-suffix` `SMP`
- `.nav-list` (6 links: `#world`, `#play`, `#join`, `#rules`, `#events`,
  `#faq`), with `.nav-foot` carrying the `vunilowsmp.net` mono address
- `.header-actions`: live `status-pill` + `Join` button
- `.nav-toggle` for ≤960 px; `.nav-scrim` is created and toggled by JS

Main:
1. `#status` — `.hero` → `.hero-inner` is three grid tracks:
   `minmax(0,1.05fr) minmax(0,0.36fr) minmax(0,0.6fr)`:
   - `.hero-main`: `.hero-live` badge, single `<h1 class="hero-title">` with a
     `.hero-suffix`, `.hero-dek`, `.address-plate` (edition switch, address
     field, copy button, note), `.hero-meta`
   - `.hero-art`: a `<figure>` holding `assets/img/hero-figure.jpg`, cropped
     from `og-cover.jpg` (480×880, wordmark-free), radial-masked and
     colour-graded (`saturate(1.12) contrast(1.06)`, `mix-blend-mode: normal`).
     Hidden at ≤960 px.
   - `.hero-side`: `.server-card` (icon, name, MOTD, players, version, state,
     refresh) + `.hero-side-note`
2. `#world` — band with prose + left-bordered `aside-note` + facts `ledger`
3. `#play` — band with `.cards` in a fixed 4-column grid
   (`repeat(4, minmax(0,1fr))`; 2 cols ≤960 px, 1 col ≤640 px), one row at
   1440: four icon + title + text cards (shops, crossplay, voice, events)
4. `#join` — band with `.steps` (four numbered `.step` rows: `.step-num`
   + `.step-body`) and `.editions` (two edition cards: address + hint)
5. `#rules` — band with `.rules-count` (`20 + 10`), `.rulebook` panel,
   tablist (Server 20 / Chat 10) driven by `js/main.js`
6. `#events` — band with prose and the `.pack-card` (kicker, pack name, size,
   rule, note, download button). No pack preview image: the old
   `pack-thumb.webp` was a 256 px upscale of a 128 px source and is deleted.
7. `#watch` — band with `.watch-row` links. Each row has `.watch-icon`,
   `.watch-copy` (`.watch-name` + `.watch-what`), `.watch-handle`, `.watch-go`.
8. `#faq` — band with `.faq` (`<details>` items). `.faq-wrap` is unconstrained;
   `.faq` itself is `max-width: 60rem` so it centres on the same axis as the
   section head.
9. `.closing` — centred band (`.closing-inner` grid, `justify-items:center`)
   with a single radial violet glow from the top, closing title, actions, note.
10. `.site-footer` — brand colophon, link rows, legal line.

## Colour tokens (shipped)

Surfaces: `--bg #0a0810`, `--bg-elev #0e0b17`, `--surface #141020`,
`--surface-2 #1b1628`, `--line #2a2338`, `--line-strong #3d3450`.
Ink: `--text #f4f2f8`, `--muted #a9a2ba`, `--dim #8f88a2`.
Accent: `--violet #7b3fe4`, `--violet-hover #8b52f0`, `--violet-press #6a33cc`,
`--violet-deep #4c1d95`, `--amethyst #a78bfa`, `--lilac #ddd3ff`.
Signal: `--green #4ade80`, `--red #f87171`, `--amber #fbbf24`.
Brand gradient: `--grad-brand` (only on the brand mark / accent fills).

`--dim` is `#8f88a2` — it clears 4.5:1 on `--surface` and `--surface-2`.
Older drafts (`#7b7490`, `#847d99`) are superseded; `verify.mjs` gates the
actual shipped value.

## Rules the build must keep

1. **No eyebrow labels.** No `.eyebrow`-style class above headings.
2. **No gradient text.** Headings are flat `--text`.
3. **No decorative noise.** No blobs, orbs, noise overlays, grid-line
   backgrounds, tickers or bento grids.
4. **One accent.** Violet. Green/red are status signals only.
5. **Mono list**: addresses, version facts, counts, handles, kickers, the
   `vunilowsmp.net` brand suffix, the hero suffix and the status pill are
   the places `--font-mono` is allowed (server-list chrome).
6. **Radius, hover, colour, motion** live where `verify.mjs` checks:
   - every radius is a `--r-*` token (plus `50%` and `1px`);
   - every `:hover` is inside `@media (hover: hover) and (pointer: fine)`;
   - at least 3 `:active` press rules;
   - no `transition: all`; transitions ≤ 300 ms except the `.reveal` rule
     (≤ 420 ms); the only slow loop is `status-pulse` (≤ 500 ms);
   - every `#hex` lives in `:root` (plain `#fff` allowed on accent fills).
7. **Type scale.** Body 1rem. Sizes come from a fixed rem set:
   `0.6875, 0.75, 0.875, 1, 1.125, 1.375, 1.75 rem` plus three heading
   clamps: hero `clamp(3.25rem, 8.6vw, 5.75rem)`, band titles
   `clamp(1.875rem, 3.4vw, 2.5rem)`, closing
   `clamp(2rem, 4vw, 2.875rem)`. No fractional `vw` clamps.
8. **Reveal is gated on `html:not(.no-js)`** so no-JS and reduced-motion
   readers see everything.
9. **Mobile nav** state is `.site-header.is-nav-open` (the class JS sets).
10. **Scroll-spy** threshold is `header.offsetHeight + clamp(vh*0.2, 96px, 190px)`.

## A note on `index.html` size

`index.html` carries an inline `application/ld+json` block in `<head>` (Scout's
SEO packet, §2): `Organization`, `WebSite`, `VideoGame`, `WebPage`, `FAQPage`.
`verify.mjs` parses it and fails if it links a Discord invite, states a rating,
player count or offer, or its FAQ answers differ from the visible FAQ text.
When you edit a FAQ answer, update the JSON-LD copy in the same commit.

## Hooks `main.js` depends on

`data-status`, `data-status-pill`, `data-status-state`, `data-status-players`,
`data-status-version`, `data-status-ping`, `data-copy`, `data-edition`,
`data-address`, `data-address-note`, `data-nav-toggle`, `data-toast`, `data-year`.
Every CSS class used by HTML must exist in CSS and vice versa (`verify.mjs`).

## Content rules (non-negotiable)

- Never invent a Discord invite URL. In-game `/discord` is the only path.
  Discord work is parked (owner's account is limited).
- Never invent player counts, dates, season end dates, or world stats.
- Java `vunilowsmp.net`; Bedrock `vunilowsmp.net:25565` (crossplay is live
  on UDP 25565, not 19132).
- 20 server rules, 10 chat rules, verbatim from the list.
- Voice is Simple Voice Chat, optional, Java only. Bedrock plays without it.
- Resource pack is `assets/downloads/vunilow-verity-pack.zip`, ~2.4 MB.
- Lies about screenshots are banned: no fake in-game shots. The hero figure
  is a crop of the existing cover art, not a fabricated screenshot.
- Listings mirror the ping version (26.2), not 26.3.

## Budgets

- `index.html` ≤ 70 KB · `js/main.js` ≤ 16 KB · fonts ≤ 200 KB ·
  no remote requests at load (fonts are local woff2; the JSON-LD URLs are
  metadata, not fetched).
- `verify.mjs` and `browser-qa.mjs` must both pass before a push.

## Open spec amendments (pending)

- Nothing shipped yet for a store; do not add one until the owner confirms
  processor and what is sold.
- "No ranks for sale" and vote rewards are unconfirmed owner answers.
