# Vunilow SMP — website

The official marketing site for **Vunilow SMP**, a Java + Bedrock shop-survival Minecraft server.
It is a single, fast, static page: no framework, no CDN, no trackers, no cookies. Everything —
fonts, images, the resource pack — is served from this repository so the site also works when
opened straight from disk (`file://`) and when hosted on GitHub Pages at
**https://www.vunilowsmp.net/**.

---

## Brand facts

Use these exactly. Do not invent Discord invite links, player counts or dates.

| Item | Value |
| --- | --- |
| Name | Vunilow SMP |
| Website | https://www.vunilowsmp.net/ (canonical host — `www`) |
| Java server address | `vunilowsmp.net` |
| Bedrock server address | `vunilowsmp.net:25565` (port `25565`) |
| Genre | Minecraft shop survival server (SMP) for **Java and Bedrock** |
| Season | Season 1 is live |
| Voice | Proximity voice chat via **Simple Voice Chat** (optional; no mods required to play) |
| Custom events | Including **Lord Verity** |
| Resource pack | Optional *Lord Verity* pack — Java resource pack, ~2.4 MB, at `assets/downloads/vunilow-verity-pack.zip` |
| YouTube | https://www.youtube.com/@VunilowSMP |
| Twitch | https://www.twitch.tv/vunilowttv |
| Discord | **In-game only** — run `/discord` on the server. There is no public invite URL. |

> Vunilow SMP is not affiliated with Mojang Studios or Microsoft.

---

## File map

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: head/SEO meta, header, hero, server status card, join steps, feature bento, resource-pack band, rules tabs, YouTube wall, FAQ, footer. Content lives in the HTML, so the site reads fine with JavaScript off. |
| `404.html` | Static "page not found" page reused by GitHub Pages; carries `noindex` and links back to the homepage. |
| `css/theme.css` | Design tokens, reset, typography, layout primitives, header/nav, buttons, pills, toast, footer, utilities. |
| `css/sections.css` | Section layouts (hero, ticker, bento, join, pack, rules, watch, FAQ, CTA, 404) and responsive rules. |
| `js/main.js` | Progressive enhancement only: live status, copy-IP buttons, rules tabs, mobile nav, reveal/scrollspy, footer year, toasts. |
| `assets/img/` | Optimised brand art, icons and social images (`favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png`, `og-cover.jpg`, `logo-192.webp`, `amethyst-cube.webp`, …). |
| `assets/fonts/` | Self-hosted latin subsets (Sora, Instrument Sans, JetBrains Mono) and the generated `fonts.css`. |
| `assets/downloads/` | The optional Lord Verity resource pack (`vunilow-verity-pack.zip`). |
| `source_assets/` | Full-size source art for `scripts/optimize-assets.py`; git-ignored, never deployed. |
| `scripts/` | `verify.mjs` (static checks), `browser-qa.mjs` (headless layout/console QA), `fetch-fonts.mjs` (re-download fonts), `optimize-assets.py` (re-encode images). |
| `CNAME` | Custom domain for GitHub Pages: `www.vunilowsmp.net`. |
| `.nojekyll` | Tells GitHub Pages to serve the folder as-is (no Jekyll build). |
| `robots.txt` | Allows all crawlers and points to the sitemap. |
| `sitemap.xml` | XML sitemap with the single canonical homepage URL. |
| `site.webmanifest` | PWA manifest (name, icons, theme colour) linked from `index.html`. |
| `_headers` | Security and caching headers for Netlify/Cloudflare-style hosts. GitHub Pages ignores it. |
| `DESIGN_SPEC.md` | The design and build brief: brand facts, tokens, section list, budgets. |

---

## Preview locally

The site uses **relative paths only**, so any static file server works. From the project root:

```bash
# Option A — Python 3 (already installed on most machines)
python -m http.server 8000

# Option B — Node
npx serve -l 8000
```

Then open <http://localhost:8000/>. You can also double-click `index.html` — it is built to
work from `file://` — but a server gives you the same caching and MIME behaviour as production.

---

## Checks

Both scripts use plain Node (no `npm install` needed). Run them from the project root before
every handoff or deploy:

```bash
node scripts/verify.mjs        # structure, head/SEO meta, links, images, a11y, budgets, deploy files
node scripts/browser-qa.mjs    # headless browser: screenshots + layout/console checks (writes to qa/)
```

`verify.mjs` exits `0` when the site is shippable and prints a readable list of problems
otherwise. `browser-qa.mjs` starts its own tiny static server, drives Microsoft Edge headless
over CDP at several viewports (set `EDGE_PATH` if Edge lives somewhere unusual; pass `--keep` to
leave the browser open) and writes screenshots to `qa/`. Treat a non-zero exit as "do not deploy".

---

## Live status API

The header status pill and the status panel show whether the server is online and how many
players are connected. JavaScript fetches the free, key-less **mcsrvstat.us** API:

```
https://api.mcsrvstat.us/3/vunilowsmp.net
```

It returns JSON roughly like:

```json
{
  "online": true,
  "players": { "online": 12, "max": 100 },
  "version": "1.21.x",
  "icon": "data:image/png;base64,..."
}
```

The page is designed to look intentional when the server is offline or the API is slow: the
initial markup says "Checking status", the script falls back to an offline/neutral state on any
error or timeout, and a status is never communicated by colour alone. Nothing is stored or
tracked.

**Swapping the API.** The endpoint is used in one place — the status fetch at the top of
`js/main.js`. To point the site at a different provider, replace the URL there and map the new
response onto the same values the script already uses for online state, player count and
version. If the new host is on another origin, also add it to `connect-src` in the optional
Content-Security-Policy block at the bottom of `_headers` (and enable that block). Then re-run
`node scripts/browser-qa.mjs` to confirm the pill and panel still update.

---

## Regenerating assets

You normally never need to, but if branding changes:

```bash
# Fonts — downloads the latin subsets from Google Fonts into assets/fonts/
# and rewrites assets/fonts/fonts.css. Needs network access.
node scripts/fetch-fonts.mjs

# Images — re-encodes WebP/JPEG variants, favicons and the pack thumbnail
# from the source PNGs. Needs Python 3 with Pillow (pip install pillow).
python scripts/optimize-assets.py
```

`optimize-assets.py` reads the full-size source art in `source_assets/img/` (e.g. `logo.png`,
`amethyst-cube.png`, `og-banner.png`) and writes only the derived files into `assets/img/`
(`*.webp`, `og-cover.jpg`, `favicon-*.png`, `apple-touch-icon.png`, `pack-thumb.webp`).
`source_assets/` is git-ignored: it is the regeneration input, not part of the published build,
so keep the originals there rather than in `assets/img/`. Do not edit the generated files by
hand. Font filenames are fixed by `fetch-fonts.mjs`; keep them in sync with `fonts.css` if you
change families or weights.

---

## Deploying to GitHub Pages

The site is hosted from the public repository **`filbygblh/Vunilow-Smp`**, branch **`main`**,
with the custom domain **`www.vunilowsmp.net`**.

1. **Push to `main`.** GitHub Pages serves the repository root of `main`. Commit any content
   change together with `CNAME` and `.nojekyll` (both are already in this folder).
2. **Pages settings.** In the repo: *Settings → Pages*.
   - **Source:** *Deploy from a branch* → branch **`main`**, folder **`/ (root)`**.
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

`site.webmanifest` is linked from `index.html` and points at `assets/img/favicon-192.png` and
`assets/img/favicon-32.png`, which live in this repository. If you move or rename them, update
both the manifest and the `<link rel="icon">` tags.

---

## Editing content

- **Everything readable is in `index.html`.** Headings, paragraphs, rules, FAQ answers, links and
  the footer are plain HTML; `js/main.js` only enhances them. Search for the visible sentence and
  edit in place.
- **Server address.** The Java and Bedrock addresses appear in several places (header, hero,
  join steps, footer) as visible text and as `data-copy="…"` attributes on the copy buttons.
  Change both whenever the address or port changes, then update the `<title>`, meta description,
  Open Graph tags and `sitemap.xml` so search engines see the new address too.
- **SEO metadata.** `<title>`, `<meta name="description">`, Open Graph/Twitter tags and the
  canonical URL all live in the top of `index.html`. If the page's main keyword focus changes,
  update them together with `sitemap.xml` (`<lastmod>`).
- **Tone.** Keep sentences short and concrete, keep the keyword phrases *Minecraft shop survival
  server*, *Java and Bedrock* and *proximity voice chat* in headings or the first screen, and do
  not add claims the brand facts above cannot back up.
- **Images.** Always keep `width`/`height` on `<img>` and give meaningful images real `alt`
  text; purely decorative art uses `alt=""`.
- **After any edit**, run `node scripts/verify.mjs` (and `node scripts/browser-qa.mjs` for visual
  or script changes). If `sitemap.xml` content changed meaningfully, bump `<lastmod>` to the
  date of the change.

---

## Credits

Design and build by the Vunilow SMP team. Type: Sora, Instrument Sans and JetBrains Mono
(self-hosted, SIL Open Font License). Icons are inline SVG in `index.html`.
