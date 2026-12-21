#!/usr/bin/env node
/**
 * Structural, SEO, accessibility and budget checks for the Vunilow SMP site.
 * Runs with plain Node (no dependencies):  node scripts/verify.mjs
 * Exits 1 with a readable list of problems, 0 when the site is shippable.
 */
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const notes = [];
const fail = (m) => problems.push(m);
const note = (m) => notes.push(m);
const read = (p) => readFileSync(path.join(root, p), "utf8");
const size = (p) => (existsSync(path.join(root, p)) ? statSync(path.join(root, p)).size : 0);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

/* ---------------------------------------------------------------- files */
const required = [
  "index.html",
  "404.html",
  "css/theme.css",
  "css/sections.css",
  "js/main.js",
  "README.md",
  "robots.txt",
  "sitemap.xml",
  "site.webmanifest",
  "CNAME",
  "_headers",
  ".nojekyll",
  "assets/img/favicon-32.png",
  "assets/img/apple-touch-icon.png",
  "assets/img/og-cover.jpg",
  "assets/img/logo-192.webp",
  "assets/fonts/fonts.css",
  "assets/downloads/vunilow-verity-pack.zip",
];
for (const f of required) if (!existsSync(path.join(root, f))) fail(`missing file: ${f}`);

const html = existsSync(path.join(root, "index.html")) ? read("index.html") : "";
const notFound = existsSync(path.join(root, "404.html")) ? read("404.html") : "";

/* ---------------------------------------------------------------- head */
const attr = (name, source = html) => {
  const m = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i").exec(source)
    ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, "i").exec(source);
  return m ? m[1] : null;
};

const title = (/<title>([\s\S]*?)<\/title>/i.exec(html) ?? [, ""])[1].trim();
if (!title) fail("index.html has no <title>");
else if (title.length < 15 || title.length > 65) fail(`title is ${title.length} chars (want 15–65): "${title}"`);

const desc = attr("description");
if (!desc) fail("missing meta description");
else if (desc.length < 50 || desc.length > 165) fail(`description is ${desc.length} chars (want 50–165)`);

if (!/<html[^>]+lang=["'][a-z-]+["']/i.test(html)) fail("html element needs a lang attribute");
if (!/<meta[^>]+name=["']viewport["'][^>]*width=device-width/i.test(html)) fail("missing responsive viewport meta");
for (const k of ["og:title", "og:description", "og:image", "og:url", "og:type"]) if (!attr(k)) fail(`missing ${k}`);
if (!attr("twitter:card")) fail("missing twitter:card");
if (!/<link[^>]+rel=["']canonical["']/i.test(html)) fail("missing canonical link");
if (!/<meta[^>]+name=["']theme-color["']/i.test(html)) fail("missing theme-color");
if (!/<link[^>]+rel=["']manifest["']/i.test(html)) fail("missing web manifest link");

/* --------------------------------------------------------------- headings */
const h1s = (html.match(/<h1\b/g) ?? []).length;
if (h1s !== 1) fail(`expected exactly one <h1>, found ${h1s}`);
if (!/<main\b/.test(html)) fail("missing <main> landmark");
if (!/<header\b/.test(html)) fail("missing <header>");
if (!/<footer\b/.test(html)) fail("missing <footer>");
if (!/class=["'][^"']*skip-link/.test(html)) fail("missing skip link");
if ((html.match(/<h2\b/g) ?? []).length < 6) fail("expected at least six <h2> section headings");

/* ------------------------------------------------------------------ ids */
const ids = [...html.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) fail(`duplicate ids: ${[...new Set(dupes)].join(", ")}`);

const anchors = [...html.matchAll(/href=["']#([A-Za-z0-9_-]+)["']/g)].map((m) => m[1]);
const broken = [...new Set(anchors)].filter((a) => !ids.includes(a));
if (broken.length) fail(`in-page links with no target: ${broken.join(", ")}`);

/* -------------------------------------------------------------- images */
const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
imgs.forEach((tag, i) => {
  if (!/\salt=/.test(tag)) fail(`img #${i + 1} has no alt attribute: ${tag.slice(0, 70)}`);
  if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) fail(`img #${i + 1} needs width and height: ${tag.slice(0, 70)}`);
});

/* ------------------------------------------------- local asset references */
const refs = new Set();
for (const m of html.matchAll(/(?:src|href)=["']([^"'#][^"']*)["']/g)) refs.add(m[1]);
for (const m of notFound.matchAll(/(?:src|href)=["']([^"'#][^"']*)["']/g)) refs.add(m[1]);
for (const m of html.matchAll(/url\((?:["'])?(?!https?:|data:)([^"')]+)(?:["'])?\)/g)) refs.add(m[1]);

for (const ref of refs) {
  if (/^(https?:|mailto:|data:|#|\/\/)/i.test(ref)) {
    if (/^(?:\/|\.\.\/)/.test(ref)) fail(`root-absolute path breaks file:// and Pages: ${ref}`);
    continue;
  }
  const [filePart, fragment] = ref.split("#");
  const file = filePart.split("?")[0];
  const target = path.join(root, file);
  if (!existsSync(target)) {
    fail(`referenced file does not exist: ${ref}`);
    continue;
  }
  if (fragment && /\.html?$/i.test(file)) {
    const targetIds = [...readFileSync(target, "utf8").matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]);
    if (!targetIds.includes(fragment)) fail(`cross-page link with no target: ${ref}`);
  }
}

/* ---------------------------------------------------------------- scripts */
const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
scripts.forEach((attrs, i) => {
  if (!/\bsrc=/.test(attrs)) return;
  if (!/\bdefer\b/.test(attrs) && !/\basync\b/.test(attrs)) fail(`external script #${i + 1} is render-blocking (add defer)`);
  if (/^https?:/i.test(attrs)) fail("external script source found — the site must stay dependency-free");
});
if (/<style\b/.test(html)) fail("inline <style> block found — styles belong in css/");

/* --------------------------------------------------------------- sprites */
const symbols = new Set([...html.matchAll(/<symbol[^>]+id=["']([^"']+)["']/g)].map((m) => m[1]));
for (const m of html.matchAll(/<use[^>]+href=["']#([^"']+)["']/g)) {
  if (!symbols.has(m[1])) fail(`<use> points at missing symbol #${m[1]}`);
}
if (symbols.size < 10) fail(`svg sprite has only ${symbols.size} symbols`);

/* ------------------------------------------------------------------ a11y */
if ((html.match(/<button\b/g) ?? []).length) {
  for (const [tag] of html.matchAll(/<button\b[^>]*>(?:\s*<svg[^>]*>(?:[\s\S]*?)<\/svg>)?\s*<\/button>/g)) {
    if (!/aria-label=/.test(tag)) fail(`icon-only button without aria-label: ${tag.slice(0, 80)}`);
  }
}
for (const m of html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/g)) {
  if (!/rel=["'][^"']*noopener/.test(m[0])) fail(`target=_blank without rel=noopener: ${m[0].slice(0, 80)}`);
}
if (!/aria-live=/.test(html)) fail("no aria-live region — status/toast updates must be announced");
if (!/role=["']tablist["']/.test(html)) fail("rules tabs need role=tablist");
if (!/role=["']tabpanel["']/.test(html)) fail("rules tabs need role=tabpanel");
if ((html.match(/<details\b/g) ?? []).length < 4) fail("FAQ should use <details> elements");

/* ------------------------------------------------------------ de-slop gate */
// The v1 page failed review as machine-made. These guards keep the tells out.
const allCss = ["css/theme.css", "css/sections.css"].filter((f) => existsSync(path.join(root, f))).map(read).join("\n");
const bannedClasses = /\b(gradient-text|eyebrow|eyebrow-dot|eyebrow-sep|ticker|ticker-track|marquee|bento|bento-card|orb|orb-layer|blob|hero-bg|hero-pixels|cta-glow)\b/;
if (bannedClasses.test(html)) fail(`de-slop: index.html still uses a banned v1 class (${(html.match(bannedClasses) ?? [""])[0]})`);
if (/\.(gradient-text|eyebrow|ticker|ticker-track|marquee|bento|bento-card|hero-bg|hero-pixels|cta-glow|orb-layer)\b/.test(allCss)) {
  fail(`de-slop: CSS still defines a banned v1 class (${(allCss.match(/\.(gradient-text|eyebrow|ticker|ticker-track|marquee|bento|bento-card|hero-bg|hero-pixels|cta-glow|orb-layer)\b/) ?? [""])[0]})`);
}
// Em dashes are a known LLM tell. A lone `—` placeholder inside an element
// (the unknown player count before the status call returns) is not prose.
const prose = html.replace(/<!--[\s\S]*?-->/g, "").replace(/>—</g, "><");
if (prose.includes("—")) fail(`de-slop: index.html prose contains an em dash (count ${(prose.match(/—/g) ?? []).length})`);
const slopPhrases = [
  /built to last/i, /questions,?\s*answered/i, /already running/i, /economy that matters/i,
  /game[- ]chang/i, /elevate your/i, /unleash/i, /seamless/i, /next[- ]level/i, /take it to the next/i,
  /not just .{0,30},? but /i, /where .{0,30} meets/i, /whether you.{0,40} or /i,
];
for (const re of slopPhrases) if (re.test(prose)) fail(`de-slop: slop phrase found in index.html: ${re}`);
// No gradient text: headings and inline spans must be flat colour.
if (/gradient-text/.test(html)) fail("de-slop: gradient-text returned");
// The reveal contract: hidden-until-scrolled is only allowed with JS on.
if (existsSync(path.join(root, "css/theme.css")) && !/html:not\(\.no-js\)\s+\.reveal/.test(read("css/theme.css"))) {
  fail("de-slop: theme.css must gate .reveal on html:not(.no-js) so no-JS readers see everything");
}
// Behaviour hooks the redesign depends on.
for (const hook of ["data-status", "data-status-pill", "data-copy", "data-edition", "data-address", "data-nav-toggle", "data-toast"]) {
  if (!html.includes(hook)) fail(`index.html is missing the ${hook} hook`);
}
if (!/class=["'][^"']*address-plate/.test(html) || !/class=["'][^"']*server-card/.test(html)) fail("index.html is missing the hero address plate or server card");
if (/<section[^>]*class=["'][^"']*hero/.test(html) && (html.match(/<h1\b/g) ?? []).length !== 1) fail("hero must hold the single h1");

/* --------------------------------------------------------------- css/js */
const css = ["css/theme.css", "css/sections.css"].filter((f) => existsSync(path.join(root, f)));
for (const file of css) {
  const text = read(file);
  const open = (text.match(/{/g) ?? []).length;
  const close = (text.match(/}/g) ?? []).length;
  if (open !== close) fail(`${file}: unbalanced braces (${open} { vs ${close} })`);
  if (/@import\s+url\(\s*["']?https?:/i.test(text)) fail(`${file}: remote @import found`);
  if (!/@media/.test(text)) fail(`${file}: no media queries — the layout must be responsive`);
  // theme.css carries the design system; sections.css carries all eleven page
  // sections plus their responsive rules. Gzipped both together stay ~12 KB.
  const budget = file === "css/sections.css" ? 40 * 1024 : 32 * 1024;
  if (size(file) > budget) fail(`${file} is ${kb(size(file))} (budget ${kb(budget)})`);
}

const theme = css.includes("css/theme.css") ? read("css/theme.css") : "";
const tokens = [
  "--bg", "--bg-elev", "--surface", "--surface-2", "--line", "--line-strong", "--text", "--muted",
  "--dim", "--violet", "--violet-deep", "--amethyst", "--lilac", "--green", "--red",
  "--grad-brand", "--radius", "--shadow-card", "--shadow-glow",
  "--font-display", "--font-body", "--font-mono", "--container", "--gutter", "--section-y",
  "--header-h", "--ease",
];
for (const t of tokens) if (!new RegExp(`${t}\\s*:`).test(theme)) fail(`theme.css does not define ${t}`);

const js = existsSync(path.join(root, "js/main.js")) ? read("js/main.js") : "";
if (size("js/main.js") > 16 * 1024) fail(`js/main.js is ${kb(size("js/main.js"))} (budget 16 KB)`);
for (const needed of ["mcsrvstat", "clipboard", "IntersectionObserver", "prefers-reduced-motion"]) {
  if (!js.includes(needed)) fail(`js/main.js does not mention ${needed}`);
}
if (/document\.write/.test(js)) fail("js/main.js uses document.write");

/* --------------------------------------------------------------- fonts */
const fontsCss = existsSync(path.join(root, "assets/fonts/fonts.css")) ? read("assets/fonts/fonts.css") : "";
const faceCount = (fontsCss.match(/@font-face/g) ?? []).length;
// Four variable faces (Sora, Instrument Sans upright + italic, JetBrains Mono).
if (faceCount < 4) fail(`fonts.css declares only ${faceCount} faces (want 4 variable faces)`);
if (/https?:\/\//.test(fontsCss)) fail("fonts.css references a remote URL");
for (const m of fontsCss.matchAll(/url\(['"]?\.\/([^'")]+)['"]?\)/g)) {
  if (!existsSync(path.join(root, "assets/fonts", m[1]))) fail(`fonts.css points at missing file: assets/fonts/${m[1]}`);
}
const fontBytes = existsSync(path.join(root, "assets/fonts"))
  ? readdirSync(path.join(root, "assets/fonts")).filter((f) => f.endsWith(".woff2"))
      .reduce((n, f) => n + size(`assets/fonts/${f}`), 0)
  : 0;
if (fontBytes > 200 * 1024) fail(`font payload is ${kb(fontBytes)} (budget 200 KB)`);

/* ---------------------------------------------------------------- deploy */
const cname = existsSync(path.join(root, "CNAME")) ? read("CNAME").trim() : "";
if (cname !== "www.vunilowsmp.net") fail(`CNAME should be www.vunilowsmp.net, got "${cname}"`);

const robots = existsSync(path.join(root, "robots.txt")) ? read("robots.txt") : "";
if (!/Sitemap:/i.test(robots)) fail("robots.txt has no Sitemap: line");
if (/Disallow:\s*\/\s*$/m.test(robots)) fail("robots.txt blocks the whole site");

const sitemap = existsSync(path.join(root, "sitemap.xml")) ? read("sitemap.xml") : "";
if (!/https:\/\/www\.vunilowsmp\.net\//.test(sitemap)) fail("sitemap.xml has no canonical URL");

const manifest = existsSync(path.join(root, "site.webmanifest")) ? JSON.parse(read("site.webmanifest")) : {};
if (!manifest.name || !manifest.icons?.length) fail("site.webmanifest needs name and icons");
if (manifest.icons?.some((i) => !existsSync(path.join(root, i.src)))) fail("site.webmanifest references a missing icon");

const headers = existsSync(path.join(root, "_headers")) ? read("_headers") : "";
for (const h of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"]) {
  if (!headers.includes(h)) fail(`_headers is missing ${h}`);
}

/* ----------------------------------------------------------- 404 checks */
if (notFound) {
  if (!/noindex/i.test(notFound)) note("404.html could use a robots noindex meta");
  if (!/404/.test(notFound)) fail("404.html does not mention 404");
}

/* ------------------------------------------------------------- budgets */
if (size("index.html") > 70 * 1024) fail(`index.html is ${kb(size("index.html"))} (budget 70 KB)`);
if (!/loading=["']lazy["']/.test(html)) fail("no lazy-loaded images below the fold");

/* ------------------------------------------------------------- report */
console.log(`\nVunilow SMP — site verification`);
console.log(`  index.html ${kb(size("index.html"))} · theme.css ${existsSync(path.join(root, "css/theme.css")) ? kb(size("css/theme.css")) : "—"} · sections.css ${existsSync(path.join(root, "css/sections.css")) ? kb(size("css/sections.css")) : "—"} · main.js ${existsSync(path.join(root, "js/main.js")) ? kb(size("js/main.js")) : "—"} · fonts ${kb(fontBytes)}`);
for (const n of notes) console.log(`  note: ${n}`);
if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? "" : "s"}:\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`\n  ✓ ${required.length} files present · head, landmarks, ids, links, images, a11y, budgets, deploy config all pass\n`);
