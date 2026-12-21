# Vunilow SMP - website

The official front page for **Vunilow SMP**, a Minecraft shop survival server for Java and Bedrock.
It is a single static page with no framework, no build step, no CDN, no trackers and no cookies.
Everything (fonts, images, the resource pack) is served from this repository, so the site works
when opened straight from disk (`file://`) and when hosted on GitHub Pages at
**https://www.vunilowsmp.net/**.

---

## Design direction (v2)

The site is a **server front page**, not a SaaS landing page. It answers three questions and
nothing else: what the world is, what it costs to try, and what the address is. The visual
language comes from the game and from printed matter, not from a component library.

What that means in practice:

- **Asymmetric sections, one idea each.** A hero with a Minecraft server-list card, a world
  section built as prose plus a facts ledger, numbered joining steps with two edition cards, a
  tabbed rulebook, an events block with the resource-pack card, plain rows for YouTube and
  Twitch, a short FAQ, and a closing address block.
- **No v1 tells.** No eyebrow labels above headings, no gradient text, no glow blobs, pixel
  confetti or grid backgrounds, no scrolling ticker, no six-card bento and no fake product UI.
  Block textures (`assets/img/tex-*.png`) are the only decoration, used at low opacity.
- **Copy is concrete and declarative.** Short sentences, no em dashes, no rhetorical questions
  in headings. The page reads as HTML with JavaScript turned off; the status pill and the rules
  tabs have no-JS states.
- **One accent colour, used sparingly**, and a single motion idea: content fades up 12px once.
  `prefers-reduced-motion` turns it off, and the hidden state is gated on `html:not(.no-js)` so
  no-JS readers never see blank sections.
- **Every number on the page is checkable.** Unknown stays unknown: live player counts show a
  plain dash until the status call returns, never a guess.

`scripts/verify.mjs` enforces the v2 rules that can be checked statically (banned v1 class names,
the no-JS reveal gate, the section/heading structure, budgets) alongside the usual SEO, link and
accessibility checks.

---

## Brand facts

Use these exactly. Do not invent Discord invite links, player counts, world stats or dates.

| Item | Value |
| --- | --- |
| Name | Vunilow SMP |
| Website | https://www.vunilowsmp.net/ (canonical host is `www`) |
| Java server address | `vunilowsmp.net` |
| Bedrock server address | `vunilowsmp.net:25565` (port `25565` is required on Bedrock) |
| Genre | Minecraft shop survival server (SMP) for **Java and Bedrock** |
| Season | Season 1 is live |
| Voice | Proximity voice chat via **Simple Voice Chat**. Optional, Java only; Bedrock plays without it and nothing breaks without it. |
| Mods | None required to play |
| Rules | 20 server rules and 10 chat rules, shown verbatim on the page |
| Custom events | Including **Lord Verity** |
| Resource pack | Optional *Lord Verity* pack ("Vunilow Verity pack" on the pack card): Java resource pack, ~2.4 MB, at `assets/downloads/vunilow-verity-pack.zip`. Cosmetic; the server is fully playable without it. |
| YouTube | https://www.youtube.com/@VunilowSMP |
| Twitch | https://www.twitch.tv/vunilowttv |
| Discord | **In-game only**: run `/discord` on the server to get the invite. There is no public invite URL. |

Vunilow SMP is not affiliated with Mojang Studios or Microsoft.

---

## What is on the page

`index.html` contains, in order:

1. **Header** - brand mark, nav links (`#world`, `#join`, `#rules`, `#events`, `#faq`), and the
   live status pill linking to the join section. Below 900px the nav collapses behind a menu
   button.
2. **Hero** (`#status`) - the `Vunilow SMP` title, a short pitch, and a 7/5 split: an address
   plate on the left with a Java/Bedrock edition switch and copy button, and a server-list card
   on the right (server icon, MOTD, live player count, version, online state). Bedrock shows
   `vunilowsmp.net:25565`; Java shows `vunilowsmp.net`.
3. **What Season 1 is** (`#world`) - two paragraphs of world prose, a voice note (Simple Voice
   Chat, optional, Java only) and a facts ledger (`dl.ledger`) listing Season, Editions,
   addresses, Mods needed, Proximity voice, Rules, the resource pack and Discord.
4. **Joining takes about four minutes** (`#join`) - four numbered steps, the address, the
   `/discord` hint and two edition cards.
5. **The rulebook** (`#rules`) - tabbed panels with the 20 server rules and 10 chat rules.
6. **Lord Verity, and the rest of the calendar** (`#events`) - event prose and the Vunilow
   Verity pack card with its download button.
7. **Where the server shows up** (`#watch`) - YouTube and Twitch rows.
8. **Before you join** (`#faq`) - native `<details>` FAQ items (Java/Bedrock, mods, voice,
   reporting, resource pack).
9. **Closing** - the address repeated with copy buttons, and the footer with social links, the
   copyright line and the canonical address.

`404.html` is a static "page not found" page that carries `<meta name="robots" content="noindex">`
and links back to the homepage. It is intentionally left out of `sitemap.xml`.

---

## File map

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: head and SEO/social meta, inline SVG icon sprite, header, hero with address plate and server-list card, world section with prose and facts ledger, joining steps and edition cards, rulebook tabs, events and pack card, watch rows, FAQ, closing block, footer. Content lives in the HTML. |
| `404.html` | Static not-found page (`noindex`), styled with the same stylesheets and script. |
| `css/theme.css` | Design tokens, reset, typography, layout primitives, header and nav, buttons, status pill, toast, footer, utilities and motion. |
| `css/sections.css` | Section layouts and responsive rules: hero, address plate, edition switch, server card, world grid, ledger, voice note, steps, rulebook tabs, events and pack card, watch rows, FAQ, closing, 404. |
| `js/main.js` | Progressive enhancement only: live status (mcsrvstat), Java/Bedrock edition switch, copy buttons and toast, rulebook tabs with keyboard support, mobile nav, header state, scroll progress and scrollspy, reveal on `IntersectionObserver` (skipped under `prefers-reduced-motion`), footer year. |
| `assets/img/` | Derived images: `favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png`, `og-cover.jpg` (2048x1152), `logo-192.webp`, `amethyst-cube.webp`, `pack-thumb.webp`, and the 16x16 block textures `tex-amethyst.png`, `tex-diamond.png`, `tex-oak_planks.png`. |
| `assets/fonts/` | Four self-hosted variable latin subsets (`sora.woff2`, `instrument-sans.woff2`, `instrument-sans-italic.woff2`, `jetbrains-mono.woff2`) plus the generated `fonts.css`. |
| `assets/downloads/` | The optional Lord Verity resource pack (`vunilow-verity-pack.zip`, ~2.4 MB). |
| `scripts/` | `verify.mjs` (static checks), `browser-qa.mjs` (headless Edge QA), `fetch-fonts.mjs` (re-download fonts), `optimize-assets.py` (re-encode images), plus the helpers `class-audit.mjs` (HTML classes vs CSS classes) and `dump-text.mjs` (plain-text dump of the page). |
| `source_assets/`, `research_assets/` | Full-size source art and research originals. Git-ignored, never deployed. |
| `content/` | Working notes folder for the copy/spec; not linked by the site. |
| `qa/` | Screenshots and logs written by `browser-qa.mjs`. Git-ignored. |
| `CNAME` | Custom domain for GitHub Pages: `www.vunilowsmp.net`. |
| `.nojekyll` | Tells GitHub Pages to serve the folder as-is (no Jekyll build). |
| `robots.txt` | Pure-ASCII file allowing all crawlers and pointing at the sitemap. 404 is omitted because it is `noindex`. |
| `sitemap.xml` | XML sitemap with the single canonical homepage URL (`lastmod` 2026-12-21, weekly, priority 1.0). |
| `site.webmanifest` | PWA manifest: name, short name, description, relative `id`/`start_url`/`scope`, standalone display, `#0a0810` background and theme colour, icons pointing at the two existing favicons. |
| `_headers` | Security headers, cache rules and explicit MIME types for Netlify/Cloudflare-style hosts. GitHub Pages ignores it. The CSP is included but commented out on purpose (see below). |
| `DESIGN_SPEC.md` | The Lead's v2 design and build brief: premise, what v1 got wrong, section list, class vocabulary, budgets, content rules. |

---

## Preview locally

The site uses **relative paths only**, so any static file server works. From the project root:

```bash
# Option A - Python 3 (already installed on most machines)
python -m http.server 8000

# Option B - Node
npx serve -l 8000
```

Then open <http://localhost:8000/>. You can also double-click `index.html`: it is built to work
from `file://`. A server gives you the same caching and MIME behaviour as production.

---

## Checks

Both main scripts use plain Node (no `npm install` needed). Run them from the project root before
every handoff or deploy:

```bash
node scripts/verify.mjs        # structure, head/SEO meta, ids, links, images, a11y, budgets, deploy files, v2 de-slop rules
node scripts/browser-qa.mjs    # headless Edge: screenshots plus layout, console and interaction checks (writes to qa/)
```

`verify.mjs` exits `0` when the site is shippable and prints a readable list of problems
otherwise. `browser-qa.mjs` starts its own tiny static server, drives Microsoft Edge headless
over CDP at several viewports (set `EDGE_PATH` if Edge lives somewhere unusual; pass `--keep` to
leave the browser open) and writes screenshots to `qa/`. Treat a non-zero exit as "do not
deploy".

While styling, two helper scripts are useful:

```bash
node scripts/class-audit.mjs   # every class used in the HTML vs every class defined in the CSS
node scripts/dump-text.mjs     # readable plain-text dump of index.html for proofreading
```

`verify.mjs` also guards the v2 direction: banned v1 class names (`.eyebrow`, ticker, bento, etc.)
must not appear, and `.reveal` may only be hidden under `html:not(.no-js)` so no-JS readers see
all content.

---

## Live status API

The header status pill and the hero server-list card show whether the server is online and how
many players are connected. `js/main.js` fetches the free, key-less **mcsrvstat.us** API:

```
https://api.mcsrvstat.us/3/vunilowsmp.net
```

It returns JSON roughly like:

```json
{
  "online": true,
  "players": { "online": 12, "max": 100 },
  "version": "1.21.x"
}
```

The initial markup shows a dash placeholder for every count, never a made-up number. When the call
succeeds, the script fills the server card and the header pill through the `[data-status*]` hooks
in `index.html` (players online, version, state, ping cells, pill text) and only fills values the
API actually returns. Any network error, non-OK response or timeout falls back to a neutral
"unavailable" state. A status is never communicated by colour alone. Requests bypass the cache
with no cookies, and nothing is stored or tracked.

**Swapping the API.** The endpoint lives in one place: the `SERVER` and `API` constants at the
top of `js/main.js`. To point the site at a different provider, replace the URL there and map the
new response onto the same DOM hooks the script already fills (`[data-status]`,
`[data-status-players]`, `[data-status-version]`, `[data-status-state]`, `[data-status-ping]`,
`[data-status-pill]`, `[data-status-pill-text]`). If the new host is on another origin, also add
it to `connect-src` in the commented-out Content-Security-Policy block at the bottom of
`_headers` before enabling it. Then re-run `node scripts/browser-qa.mjs` to confirm the pill and
card still update.

---

## Regenerating assets

You normally never need to, but if branding changes:

```bash
# Fonts - downloads the latin subsets from Google Fonts into assets/fonts/
# and rewrites assets/fonts/fonts.css. Needs network access.
node scripts/fetch-fonts.mjs

# Images - re-encodes WebP/JPEG variants, favicons and the pack thumbnail
# from the source PNGs. Needs Python 3 with Pillow (pip install pillow).
python scripts/optimize-assets.py
```

- `fetch-fonts.mjs` downloads one variable woff2 per family and style (Sora 500..800, Instrument
  Sans 400..700 normal and italic, JetBrains Mono 500..600), writes `assets/fonts/*.woff2` and
  regenerates `assets/fonts/fonts.css`. Keep the filenames in sync with the `<link rel="preload">`
  tags in `index.html` (`sora.woff2` and `instrument-sans.woff2`).
- `optimize-assets.py` reads full-size source art from `source_assets/img/` (`amethyst-cube.png`,
  `logo.png`, `og-banner.png`) and the pack zip (`pack.png`), and writes only derived files into
  `assets/img/`: `amethyst-cube.webp` (760x760), `logo-192.webp`, `og-cover.jpg` (2048x1152,
  matching `og:image:width`/`height`), `favicon-32.png`, `favicon-192.png`,
  `apple-touch-icon.png` and `pack-thumb.webp` (256x256). The 16x16 textures `tex-*.png` are not
  produced by this script.
- `source_assets/` is git-ignored: it is the regeneration input, not part of the published
  build. Do not hand-edit the generated files.

---

## Deploying to GitHub Pages

The site is hosted from the public repository **`filbygblh/Vunilow-Smp`**, branch **`main`**,
with the custom domain **`www.vunilowsmp.net`**.

1. **Push to `main`.** GitHub Pages serves the repository root of `main`. Commit any content
   change together with `CNAME` and `.nojekyll` (both are already in this folder).
2. **Pages settings.** In the repo: *Settings -> Pages*.
   - **Source:** *Deploy from a branch* -> branch **`main`**, folder **`/ (root)`**.
   - **Custom domain:** enter `www.vunilowsmp.net` and save. GitHub reads `CNAME` from the
     branch, so the field should already match.
   - Tick **Enforce HTTPS** once the certificate has been issued.
3. **DNS at your registrar** for `vunilowsmp.net`:

   | Type | Host | Value |
   | --- | --- | --- |
   | CNAME | `www` | `filbygblh.github.io` |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |

   (The four `A` records send the bare domain to GitHub, which 301-redirects it to `www` so
   the canonical URL stays `https://www.vunilowsmp.net/`.)
4. **Verify after deploy.** Open <https://www.vunilowsmp.net/>, check
   `https://www.vunilowsmp.net/404.html` and a deliberately missing path for the 404 page,
   confirm `https://www.vunilowsmp.net/CNAME`, `/robots.txt`, `/sitemap.xml` and
   `/site.webmanifest` load, and submit the sitemap in Google Search Console.
5. **Caching.** GitHub Pages does not read `_headers`. If you later front the site with
   Cloudflare Pages or Netlify, `_headers` is picked up automatically and the `CNAME`/`.nojekyll`
   files are harmless.

`site.webmanifest` is linked from both `index.html` and `404.html` and points at
`assets/img/favicon-192.png` and `assets/img/favicon-32.png`, which live in this repository. If
you move or rename them, update the manifest and the `<link rel="icon">` tags together. The
manifest's `id`, `start_url` and `scope` are relative (`"./"`) so it keeps working from
`file://` and from subpaths, and its `background_color`/`theme_color` (`#0a0810`) match the
`theme-color` meta tag in `index.html`.

---

## Editing content

- **Everything readable is in `index.html`.** Headings, paragraphs, rules, FAQ answers, links and
  the footer are plain HTML; `js/main.js` only enhances them. Search for the visible sentence and
  edit in place. When you wrap a new block in a fade-in, add the `reveal` class; never hide it
  unconditionally.
- **Server address.** `vunilowsmp.net` and `vunilowsmp.net:25565` appear throughout `index.html`
  (nav footer, hero address plate and server card, facts ledger, joining steps, edition cards,
  closing block, page footer), both as visible text and as `data-copy="..."` attributes and
  `[data-address]`/`[data-edition]` hooks. Change all of them together, update `js/main.js`
  (`SERVER` and `API`) if the host moves, then check `<title>`, the meta/Open Graph/Twitter tags,
  `sitemap.xml` and `site.webmanifest`.
- **SEO metadata.** `<title>`, `<meta name="description">`, Open Graph/Twitter tags and the
  canonical URL live at the top of `index.html`. Keep the phrases *Minecraft shop survival*,
  *Java and Bedrock* and *proximity voice* in the title, description and first screen.
- **Copy style.** Short, concrete sentences. No em dashes, no exclamation-led pitch lines, no
  rhetorical questions in headings, no "not X, but Y" constructions. The brand facts table above
  is the only source of truth for addresses, dates, counts and names; do not add a Discord invite
  link, player numbers, season dates or world stats you cannot back up.
- **Images.** Always keep `width`/`height` on `<img>` and give meaningful images real `alt` text;
  purely decorative art uses `alt=""` and `aria-hidden="true"` where appropriate.
- **Metadata files.** `robots.txt`, `sitemap.xml`, `site.webmanifest` and `_headers` are plain
  text and are kept pure ASCII. Keep `sitemap.xml` to the canonical homepage URL only; 404 stays
  out.
- **CSP.** The Content-Security-Policy in `_headers` is commented out so it cannot break the
  small inline script that removes the `no-js` class or the `fetch()` to
  `https://api.mcsrvstat.us`. If you enable it, re-test the live status card, the no-JS view and
  the rules tabs, and keep `'unsafe-inline'` for scripts and styles plus that `connect-src`.
- **After any edit**, run `node scripts/verify.mjs` (and `node scripts/browser-qa.mjs` for visual
  or script changes). If `sitemap.xml` content changed meaningfully, bump `<lastmod>` to the
  date of the change.

---

## Credits

Design and build by the Vunilow SMP team. Type: Sora, Instrument Sans and JetBrains Mono
(self-hosted, SIL Open Font License). Icons are inline SVG in the pages.
