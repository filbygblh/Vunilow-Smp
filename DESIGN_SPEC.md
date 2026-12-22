# Vunilow SMP — Design & Build Spec

The goal: the most polished, professional shop-survival server site possible. Premium,
dark, clean, fast, accessible. Think DonutSMP's confident bento layout crossed with a
modern product site (Linear/Vercel restraint), not a generic Minecraft template.

## Brand facts (do not invent beyond these)

- Name: **Vunilow SMP** (wordmark: `Vunilow` + `SMP` chip). Domain: **vunilowsmp.net**
- Java address: `Vunilowsmp.net` · Bedrock address: `VunilowSmp.net:25565` (port 25565)
- Genre: shop survival / SMP. Java + Bedrock crossplay. Proximity voice chat (Simple
  Voice Chat). Custom events including **Lord Verity**; optional resource pack
  (`assets/downloads/vunilow-verity-pack.zip`, ~2.4 MB).
- YouTube: `https://www.youtube.com/@VunilowSMP` · Twitch: `https://www.twitch.tv/vunilowttv`
- Discord is reached **in-game with `/discord`** — there is no public invite URL, so never
  fabricate one.
- Season 1 is live. No mods required. Rules must match the in-game rule books exactly
  (they are already in `index.html`).
- Live status comes from `https://api.mcsrvstat.us/3/vunilowsmp.net`. The server can be
  offline; the design must look intentional offline too.
- Existing brand art: purple/amethyst palette, isometric block renders, pixel textures,
  clean grotesk type. The site should feel like that art, not like a game forum.

## Non-negotiables

- Static HTML/CSS/JS only. No frameworks, no CDNs, no external CSS/JS libraries, no
  trackers. Fonts and images are self-hosted.
- Every page must work from `file://` as well as GitHub Pages: **relative paths only**
  (`assets/...`, `css/...`, `js/...`), never root-absolute (`/assets/...`).
- No layout shift: images need `width`/`height`; fonts are self-hosted with `swap`.
- Accessibility: keyboard operable, visible focus, semantic landmarks, one `h1`, labelled
  controls, `prefers-reduced-motion` respected, status never conveyed by colour alone.
- Responsive from 320 px to ultrawide. No horizontal scroll at any width.
- The page must remain readable with JavaScript disabled (content is in the HTML; JS only
  enhances status, copy, tabs, nav, reveal).

## Files & ownership

| Path | Owner | Notes |
| --- | --- | --- |
| `index.html` | Lead (then Sable for copy/SEO) | Source of truth for markup/classes |
| `css/theme.css` | Nova | Tokens, reset, type, layout primitives, header/nav, buttons, pills, toast, footer, utilities |
| `css/sections.css` | Forge | Hero, server card, ticker, bento, join, pack band, rules, watch, FAQ, CTA, 404, responsive |
| `js/main.js` | Pixel | Status, copy, tabs, nav, reveal, scrollspy, progress, year, toast |
| `404.html` | Pixel | Reuses the same CSS/JS |
| `README.md`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `CNAME`, `_headers`, `.nojekyll` | Sable | Deploy + SEO |
| `scripts/verify.mjs`, `scripts/browser-qa.mjs` | Lead | Milestone checks |
| `assets/**` | Lead | Do not overwrite |

Do **not** edit files you do not own. If a fix is needed elsewhere, report it in your
handoff instead of editing.

## Design tokens (theme.css must define exactly these names)

```
--bg:#07060c; --bg-elev:#0b0913; --surface:#100d1b; --surface-2:#161126;
--surface-3:#1c1630;
--line:rgba(255,255,255,.08); --line-strong:rgba(255,255,255,.15);
--text:#f5f2fc; --muted:#aaa3c0; --dim:#827b99;
--violet:#a855f7; --violet-deep:#7c3aed; --amethyst:#c084fc; --lilac:#ead9ff;
--green:#3ddc97; --red:#fb7185; --amber:#fbbf24;
--grad-brand:linear-gradient(135deg,#e9d5ff 0%,#c084fc 42%,#8b5cf6 100%);
--radius-xs:8px; --radius-sm:12px; --radius:16px; --radius-lg:22px; --radius-xl:30px;
--shadow-sm:0 1px 0 rgba(255,255,255,.05) inset,0 10px 30px -20px rgba(0,0,0,.9);
--shadow-card:0 30px 80px -40px rgba(0,0,0,1);
--shadow-glow:0 0 80px -20px rgba(168,85,247,.5);
--font-display:'Sora',ui-sans-serif,system-ui,sans-serif;
--font-body:'Instrument Sans',ui-sans-serif,system-ui,sans-serif;
--font-mono:'JetBrains Mono',ui-monospace,SFMono-Regular,monospace;
--container:1200px;
--gutter:clamp(20px,4vw,40px);
--section-y:clamp(72px,9vw,128px);
--header-h:72px;
--ease:cubic-bezier(.2,.7,.3,1);
```

Type scale: hero `clamp(2.9rem,6.2vw,5.15rem)/.96` weight 800 tracking `-.045em`; h2
`clamp(2rem,3.7vw,3.15rem)/1.04` weight 700 tracking `-.03em`; h3 `1.05–1.35rem` weight
600; body `1rem/1.65`; lead `clamp(1.05rem,1.5vw,1.2rem)/1.6` in `--muted`; eyebrow is
mono, `0.72rem`, uppercase, tracking `.16em`, in `--lilac` at 80% opacity.

## Layout primitives

- `.container` = `width:min(100% - 2*var(--gutter), var(--container)); margin-inline:auto`
- `.section` = vertical rhythm `padding-block:var(--section-y)`; `scroll-margin-top:calc(var(--header-h) + 24px)`
- `.section-head` = eyebrow + `.section-title` + `.section-lead`, max-width ~62ch
- `.section--alt` gets a slightly lighter band (subtle gradient), never a hard stripe.
- `.gradient-text` = brand gradient clipped to text with a fallback colour.

## Component contract (classes exist in index.html; style them, don't rename)

**Header** `.site-header` (sticky, glass on scroll via `.is-scrolled`), `.header-inner`,
`.brand` (`.brand-mark`, `.brand-name`, `.brand-suffix`), `.nav`/`.nav-list`/`.nav-link`
(`.is-active`), `.header-actions`, `.status-pill` (`data-state="online|offline|loading|error"`),
`.status-dot`, `.btn`/`.btn-primary`/`.btn-ghost`/`.btn-sm`/`.btn-lg`, `.nav-toggle`
(with `.is-open` state on `.site-header`), `.nav-scrim`, `.skip-link`, `.sr-only`.

**Hero** `.hero`, `.hero-bg`, `.hero-grid-lines`, `.hero-glow` (`--a`,`--b`), `.hero-cube`,
`.hero-pixels`/`.pixel`, `.hero-grid` (2-col, copy + panel), `.hero-copy`, `.eyebrow`,
`.eyebrow-dot`, `.hero-title`, `.hero-sub`, `.hero-actions`, `.hero-meta`, `.hero-panel`.

**Server card** `.server-card` (`data-state`), `.server-card-top`, `.server-id`,
`.server-icon`, `.server-name`, `.server-tag`, `.live-pill`, `.live-dot`, `.server-players`,
`.players-main`, `.players-value`, `.players-sep`, `.players-max`, `.players-label`,
`.players-note`, `.ip-list`, `.ip-row`, `.ip-kind`, `.ip-value`, `.ip-copy`, `.server-facts`
(dl), `.server-refresh` (`.is-loading`), `.panel-note`.

**Ticker** `.ticker`, `.ticker-track`, `.ticker-item`, `.ticker-sep` — duplicated content,
CSS marquee that pauses on hover and is static under reduced motion.

**Bento** `.bento`, `.bento-card` (+ `--feature`, `--crossplay`, `--voice`, `--events`,
`--builds`, `--fair`), `.card-top`, `.card-icon`, `.card-tag`, `.card-title`, `.card-text`,
`.card-link`, `.shop-demo`, `.shop-demo-head`, `.shop-row`, `.shop-thumb`, `.shop-name`,
`.shop-action`, `.shop-foot`, `.platform-chips`, `.chip`, `.voice-wave`, `.voice-wave span`,
`.events-art`, `.event-badge`.

**Join** `.join-grid`, `.edition-card` (+ `--bedrock`), `.edition-head`, `.edition-badge`,
`.edition-name`, `.edition-note`, `.steps`, `.step`, `.step-num`, `.step-text`,
`.ip-row--lg`, `.join-help`, `.join-help code`.

**Pack band** `.pack-band`, `.pack-art`, `.pack-copy`, `.pack-meta`.

**Rules** `.rules-layout`, `.rules-intro`, `.rules-callout`, `.rules-fine`, `.rules-panel`,
`.tabs` (`role=tablist`), `.tab` (`.is-active`, `aria-selected`), `.tab-count`, `.tab-panel`,
`.rule-list`, `.rule`, `.rule-num`, `.rule-text`, `.rule-note`.

**Watch** `.watch-grid`, `.watch-card` (+ `--yt`, `--tw`), `.watch-art`, `.watch-body`,
`.watch-platform`, `.watch-handle`, `.watch-text`, `.watch-link`.

**FAQ** `.faq-layout`, `.faq-intro`, `.faq-list`, `.faq-item` (`details`), `.faq-q`
(`summary`), `.faq-a`, `.faq-icon`.

**CTA** `.cta-section`, `.cta`, `.cta-art`, `.cta-glow`, `.cta-actions`, `.cta-note`.

**Footer** `.site-footer`, `.footer-grid`, `.footer-brand`, `.footer-desc`, `.footer-col`,
`.footer-title`, `.footer-links`, `.footer-ip`, `.footer-bottom`, `.footer-legal`, `.to-top`.

**Utility** `.reveal` (+ `.is-visible`; `--i` stagger 0–5), `.scroll-progress` >
`[data-scroll-progress]`, `.toast` (+ `.is-visible`), `.icon`, `.svg-sprite`, `.no-js`.

## Motion

- Micro-interactions 160–220 ms; entrances 500–700 ms; only `transform`/`opacity`/colour.
- `.reveal` starts `opacity:0; translateY(14px)`, becomes visible on intersection; the
  `no-js` fallback and reduced motion show everything immediately.
- Hover lift on cards is at most 2 px. No infinite animations except the status pulse and
  the ticker; both stop under `prefers-reduced-motion`.

## Responsive

Breakpoints: `1120px`, `960px`, `760px`, `560px`.
- ≤960: hero becomes one column, panel under copy (max-width 560); bento feature spans 12,
  other cards 6/6; rules layout stacks; watch cards stack.
- ≤760: nav collapses behind `.nav-toggle` (panel under header), bento all full width,
  join cards stack, tabs stay inline, footer 2 cols.
- ≤560: tighten gutters, hero title ~2.6rem, buttons full width where sensible, footer 1 col.
- Use `clamp()` for fluid type; test 320/390/768/1024/1440/1920.

## Accessibility details

- `.skip-link` visible on focus; focus ring `2px solid var(--amethyst)` + offset.
- Tabs: arrow/Home/End keyboard support (Pixel), correct `aria-selected`/`tabindex`.
- Copy buttons announce via the `.toast` live region.
- Status text changes are in a live region (`.live-pill` can be `aria-live="polite"`).
- Decorative art is `aria-hidden` or empty `alt`; meaningful images have alt text.
- Contrast: body text on `--bg` ≥ 7:1; `--dim` only for non-essential labels.

## Performance budget

- HTML ≤ 60 KB, each CSS ≤ 28 KB, JS ≤ 12 KB, fonts ≤ 220 KB total, hero images ≤ 250 KB.
- No render-blocking third parties; `defer` JS; lazy-load below-the-fold images.
- Lighthouse targets (mobile): Performance ≥ 90, Accessibility 100, Best Practices ≥ 95, SEO 100.

## Commands

```
node scripts/verify.mjs          # structural/SEO/a11y/static checks
node scripts/browser-qa.mjs      # headless Edge screenshots + layout/console checks
```

Both must pass before handoff. Screenshots land in `qa/`.
